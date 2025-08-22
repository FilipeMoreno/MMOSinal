import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'

export async function GET(request: NextRequest) {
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

    // Get user's backups from database
    const backups = await getUserBackups(userInfo.userId)
    
    // Calculate storage usage
    const totalStorage = backups.reduce((sum, backup) => sum + backup.fileSize, 0)
    const storageLimit = await getUserStorageLimit(userInfo.userId)

    return NextResponse.json({
      success: true,
      backups,
      storageInfo: {
        used: totalStorage,
        limit: storageLimit,
        usagePercent: (totalStorage / storageLimit) * 100
      }
    })

  } catch (error) {
    console.error('Error fetching backups:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch backups' 
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  // Legacy sync endpoint for backward compatibility
  try {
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
    
    // Create backup record from legacy upload
    const backupId = await createBackupRecord({
      userId: userInfo.userId,
      licenseKeyId: userInfo.licenseKeyId,
      backupName: body.backupName,
      cloudKey: body.cloudKey,
      fileSize: body.fileSize,
      backupHash: body.backupHash,
      appVersion: body.appVersion,
      deviceName: body.deviceName,
      uploadDate: body.uploadDate,
      retentionUntil: body.retentionUntil,
      status: body.status || 'uploaded',
      storageProvider: body.storageProvider || 'cloudflare_r2',
      compressionRatio: body.compressionRatio || 0.65
    })

    return NextResponse.json({
      success: true,
      backupId,
      message: 'Backup metadata registered'
    })

  } catch (error) {
    console.error('Error registering backup:', error)
    return NextResponse.json({ 
      error: 'Failed to register backup' 
    }, { status: 500 })
  }
}

async function validateLicenseToken(token: string) {
  // Validate license token against database
  // Return user info if valid
  return {
    userId: 'user-123',
    licenseKeyId: 'license-456',
    email: 'user@example.com'
  }
}

async function getUserBackups(userId: string) {
  // Query cloud_backups table for user's backups
  return [
    {
      id: '1',
      backupName: 'backup-2024-01-20.mmosinal',
      cloudKey: 'backups/user-123/device-456/backup-2024-01-20.mmosinal',
      fileSize: 1234567890,
      backupHash: 'sha256:abcd1234...',
      uploadDate: '2024-01-20T10:30:00Z',
      retentionUntil: '2024-04-20T10:30:00Z',
      status: 'uploaded',
      downloadCount: 0,
      lastDownloaded: null
    }
  ]
}

async function getUserStorageLimit(userId: string): Promise<number> {
  // Get user's storage limit based on subscription
  return 10 * 1024 * 1024 * 1024 // 10GB
}

async function createBackupRecord(data: any) {
  // Insert into cloud_backups table
  return 'backup-record-id'
}