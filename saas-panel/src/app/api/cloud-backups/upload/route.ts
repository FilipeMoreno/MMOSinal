import { NextRequest, NextResponse } from 'next/server'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

// SaaS manages R2 credentials centrally
const r2Client = new S3Client({
  region: 'auto',
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY!,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_KEY!,
  },
  forcePathStyle: true,
})

export async function POST(request: NextRequest) {
  try {
    // Validate license token from desktop app
    const authHeader = headers().get('authorization')
    const deviceIdHeader = headers().get('x-device-id')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Invalid authorization' }, { status: 401 })
    }

    if (!deviceIdHeader) {
      return NextResponse.json({ error: 'Device ID required' }, { status: 400 })
    }

    const licenseToken = authHeader.replace('Bearer ', '')
    
    // Validate license token and get user info
    const userInfo = await validateLicenseToken(licenseToken)
    if (!userInfo) {
      return NextResponse.json({ error: 'Invalid license' }, { status: 401 })
    }

    // Verify device is activated with this license
    const deviceActivation = await prisma.licenseActivation.findFirst({
      where: {
        licenseId: userInfo.licenseId,
        deviceId: deviceIdHeader
      }
    })

    if (!deviceActivation) {
      console.log('Device not activated with this license:', deviceIdHeader.substring(0, 8) + '***')
      return NextResponse.json({ error: 'Device not authorized for this license' }, { status: 403 })
    }

    // Update device last seen
    await prisma.licenseActivation.update({
      where: {
        id: deviceActivation.id
      },
      data: {
        lastSeen: new Date()
      }
    })

    const body = await request.json()
    const { fileName, fileSize, deviceId, appVersion } = body

    // Check user's storage quota
    const storageUsed = await getUserStorageUsage(userInfo.userId)
    const maxStorage = await getUserStorageLimit(userInfo.userId)
    
    if (storageUsed + fileSize > maxStorage) {
      return NextResponse.json({ 
        error: 'Storage quota exceeded',
        storageUsed,
        maxStorage,
        required: fileSize
      }, { status: 413 })
    }

    // Generate secure upload URL
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const key = `backups/${userInfo.userId}/${deviceId}/${timestamp}-${fileName}`

    const putCommand = new PutObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET!,
      Key: key,
      ContentType: 'application/zip',
      ContentLength: fileSize,
      Metadata: {
        'user-id': userInfo.userId,
        'device-id': deviceId,
        'app-version': appVersion,
        'upload-timestamp': new Date().toISOString(),
      }
    })

    // Create presigned URL for desktop to upload directly to R2
    const uploadUrl = await getSignedUrl(r2Client, putCommand, { 
      expiresIn: 3600 // 1 hour
    })

    // Pre-register backup metadata with additional info
    const backupId = await createBackupRecord({
      userId: userInfo.userId,
      licenseId: userInfo.licenseId,
      backupName: fileName,
      cloudKey: key,
      fileSize,
      deviceId,
      appVersion,
      status: 'PENDING',
      originalFileSize: fileSize,
      uploadStartedAt: new Date().toISOString()
    })

    return NextResponse.json({
      success: true,
      uploadUrl,
      backupId,
      key,
      expiresIn: 3600
    })

  } catch (error) {
    console.error('Upload preparation error:', error)
    return NextResponse.json({ 
      error: 'Failed to prepare upload' 
    }, { status: 500 })
  }
}

async function validateLicenseToken(token: string) {
  try {
    // Parse the license key format: MM-TYPE-ID
    const keyParts = token.split('-')
    if (keyParts.length !== 3 || keyParts[0] !== 'MM') {
      console.log('Invalid license key format:', token.substring(0, 8) + '***')
      return null
    }

    const licenseType = keyParts[1]
    const licenseIdSuffix = keyParts[2].toLowerCase()

    // Find license by type and ID suffix
    const license = await prisma.license.findFirst({
      where: {
        status: 'ACTIVE',
        type: licenseType as any,
        id: {
          endsWith: licenseIdSuffix
        }
      },
      include: {
        user: true,
        activations: true
      }
    })

    if (!license) {
      console.log('License not found for key:', token.substring(0, 8) + '***')
      return null
    }

    // Check if license has expired
    if (new Date() > new Date(license.validUntil)) {
      console.log('License expired for key:', token.substring(0, 8) + '***')
      return null
    }

    return {
      userId: license.userId,
      licenseId: license.id,
      email: license.user.email,
      deviceId: null // Will be provided in request headers
    }
  } catch (error) {
    console.error('Error validating license token:', error)
    return null
  }
}

async function getUserStorageUsage(userId: string): Promise<number> {
  try {
    const result = await prisma.cloudBackup.aggregate({
      where: {
        userId,
        status: {
          in: ['PENDING', 'UPLOADED', 'PROCESSING']
        }
      },
      _sum: {
        fileSize: true
      }
    })

    return Number(result._sum.fileSize || 0)
  } catch (error) {
    console.error('Error calculating storage usage:', error)
    return 0
  }
}

async function getUserStorageLimit(userId: string): Promise<number> {
  try {
    // Get user's active license to determine storage limit
    const license = await prisma.license.findFirst({
      where: {
        userId,
        status: 'ACTIVE'
      }
    })

    if (!license) {
      return 1 * 1024 * 1024 * 1024 // 1GB for unlicensed users
    }

    // Different storage limits based on license type
    const storageLimits = {
      TRIAL: 2 * 1024 * 1024 * 1024,      // 2GB
      BASIC: 5 * 1024 * 1024 * 1024,      // 5GB
      PROFESSIONAL: 20 * 1024 * 1024 * 1024,  // 20GB
      ENTERPRISE: 100 * 1024 * 1024 * 1024     // 100GB
    }

    return storageLimits[license.type as keyof typeof storageLimits] || storageLimits.BASIC
  } catch (error) {
    console.error('Error getting storage limit:', error)
    return 1 * 1024 * 1024 * 1024 // 1GB fallback
  }
}

async function createBackupRecord(data: any) {
  try {
    const now = new Date()
    const backup = await prisma.cloudBackup.create({
      data: {
        userId: data.userId,
        name: data.backupName,
        description: `Backup from device ${data.deviceId} using app version ${data.appVersion}`,
        fileUrl: data.cloudKey,
        fileSize: BigInt(data.fileSize),
        originalFileSize: BigInt(data.originalFileSize || data.fileSize),
        status: data.status || 'PENDING',
        deviceId: data.deviceId,
        appVersion: data.appVersion,
        uploadedAt: now,
        expiresAt: new Date(Date.now() + (90 * 24 * 60 * 60 * 1000)) // 90 days
      }
    })

    return backup.id
  } catch (error) {
    console.error('Error creating backup record:', error)
    throw error
  }
}