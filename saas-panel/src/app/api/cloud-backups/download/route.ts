import { NextRequest, NextResponse } from 'next/server'
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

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
    // Validate license token
    const authHeader = headers().get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Invalid authorization' }, { status: 401 })
    }

    const licenseToken = authHeader.replace('Bearer ', '')
    const userInfo = await validateLicenseToken(licenseToken)
    if (!userInfo) {
      return NextResponse.json({ error: 'Invalid license' }, { status: 401 })
    }

    const body = await request.json()
    const { backupId } = body

    // Verify backup belongs to user
    const backup = await getBackupById(backupId)
    if (!backup || backup.userId !== userInfo.userId) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    // Generate presigned download URL
    const getCommand = new GetObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET!,
      Key: backup.cloudKey,
      ResponseContentDisposition: `attachment; filename="${backup.backupName}"`
    })

    const downloadUrl = await getSignedUrl(r2Client, getCommand, {
      expiresIn: 3600 // 1 hour
    })

    // Update download statistics
    await updateDownloadStats(backupId)

    return NextResponse.json({
      success: true,
      downloadUrl,
      expiresIn: 3600,
      fileName: backup.backupName,
      fileSize: backup.fileSize
    })

  } catch (error) {
    console.error('Download URL generation error:', error)
    return NextResponse.json({ 
      error: 'Failed to generate download URL' 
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
      email: license.user.email
    }
  } catch (error) {
    console.error('Error validating license token:', error)
    return null
  }
}

async function getBackupById(backupId: string) {
  try {
    const backup = await prisma.cloudBackup.findUnique({
      where: { id: backupId }
    })

    if (!backup) {
      return null
    }

    return {
      id: backup.id,
      userId: backup.userId,
      cloudKey: backup.fileUrl,
      backupName: backup.name,
      fileSize: Number(backup.fileSize)
    }
  } catch (error) {
    console.error('Error fetching backup:', error)
    return null
  }
}

async function updateDownloadStats(backupId: string) {
  try {
    await prisma.cloudBackup.update({
      where: { id: backupId },
      data: {
        updatedAt: new Date()
      }
    })
  } catch (error) {
    console.error('Error updating download stats:', error)
  }
}