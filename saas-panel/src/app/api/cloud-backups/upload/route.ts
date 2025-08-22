import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { headers } from 'next/headers'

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
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Invalid authorization' }, { status: 401 })
    }

    const licenseToken = authHeader.replace('Bearer ', '')
    
    // Validate license token and get user info
    const userInfo = await validateLicenseToken(licenseToken)
    if (!userInfo) {
      return NextResponse.json({ error: 'Invalid license' }, { status: 401 })
    }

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

    // Pre-register backup metadata
    const backupId = await createBackupRecord({
      userId: userInfo.userId,
      licenseKeyId: userInfo.licenseKeyId,
      backupName: fileName,
      cloudKey: key,
      fileSize,
      deviceId,
      appVersion,
      status: 'uploading'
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
  // Implementation to validate license token and return user info
  // This should check the license_keys table and return user details
  return {
    userId: 'user-123',
    licenseKeyId: 'license-456',
    email: 'user@example.com'
  }
}

async function getUserStorageUsage(userId: string): Promise<number> {
  // Query cloud_backups table to calculate total storage used
  return 0 // Implementation needed
}

async function getUserStorageLimit(userId: string): Promise<number> {
  // Get user's storage limit based on subscription plan
  return 10 * 1024 * 1024 * 1024 // 10GB default
}

async function createBackupRecord(data: any) {
  // Create record in cloud_backups table
  return 'backup-record-id'
}