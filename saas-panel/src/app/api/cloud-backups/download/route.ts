import { NextRequest, NextResponse } from 'next/server'
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { headers } from 'next/headers'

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
  return {
    userId: 'user-123',
    licenseKeyId: 'license-456'
  }
}

async function getBackupById(backupId: string) {
  // Query cloud_backups table
  return {
    id: backupId,
    userId: 'user-123',
    cloudKey: 'backups/user-123/device-456/backup.mmosinal',
    backupName: 'backup-2024-01-20.mmosinal',
    fileSize: 1234567890
  }
}

async function updateDownloadStats(backupId: string) {
  // Update download_count and last_downloaded in cloud_backups table
}