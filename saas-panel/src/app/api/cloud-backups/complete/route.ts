import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'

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
    const { backupId, backupHash, actualFileSize } = body

    // Update backup record to completed
    await updateBackupRecord(backupId, {
      status: 'uploaded',
      backupHash,
      fileSize: actualFileSize,
      uploadDate: new Date().toISOString(),
      retentionUntil: new Date(Date.now() + (90 * 24 * 60 * 60 * 1000)).toISOString()
    })

    // Update user's storage usage
    await updateUserStorageUsage(userInfo.userId)

    return NextResponse.json({
      success: true,
      message: 'Backup completed successfully'
    })

  } catch (error) {
    console.error('Backup completion error:', error)
    return NextResponse.json({ 
      error: 'Failed to complete backup' 
    }, { status: 500 })
  }
}

async function validateLicenseToken(token: string) {
  // Same implementation as upload route
  return {
    userId: 'user-123',
    licenseKeyId: 'license-456'
  }
}

async function updateBackupRecord(backupId: string, data: any) {
  // Update cloud_backups table
}

async function updateUserStorageUsage(userId: string) {
  // Recalculate and cache user's storage usage
}