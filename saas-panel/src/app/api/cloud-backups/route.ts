import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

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
      backups: backups.map(backup => ({
        id: backup.id,
        fileName: backup.name,
        fileSize: backup.fileSize,
        uploadedAt: backup.uploadedAt,
        expiresAt: backup.expiresAt,
        downloadUrl: backup.downloadUrl,
        status: backup.status.toLowerCase(),
        backupHash: backup.backupHash
      })),
      totalCount: backups.length,
      usedStorage: totalStorage,
      storageLimit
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
  try {
    // Find license activation by key
    const activation = await prisma.licenseActivation.findFirst({
      where: {
        license: {
          key: token
        }
      },
      include: {
        license: {
          include: {
            user: true
          }
        }
      }
    })

    if (!activation) {
      return null
    }

    return {
      userId: activation.license.userId,
      licenseId: activation.license.id,
      email: activation.license.user.email,
      deviceId: activation.deviceId
    }
  } catch (error) {
    console.error('Error validating license token:', error)
    return null
  }
}

async function getUserBackups(userId: string) {
  try {
    const backups = await prisma.cloudBackup.findMany({
      where: {
        userId,
        status: {
          not: 'DELETED'
        }
      },
      orderBy: {
        uploadedAt: 'desc'
      }
    })

    return backups.map(backup => ({
      id: backup.id,
      name: backup.name,
      fileSize: Number(backup.fileSize),
      uploadedAt: backup.uploadedAt.toISOString(),
      expiresAt: backup.expiresAt?.toISOString() || null,
      downloadUrl: backup.fileUrl,
      status: backup.status,
      backupHash: null // Not stored in current schema
    }))
  } catch (error) {
    console.error('Error fetching user backups:', error)
    return []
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
    const backup = await prisma.cloudBackup.create({
      data: {
        userId: data.userId,
        name: data.backupName,
        description: `Legacy backup sync from ${data.deviceName}`,
        fileUrl: data.cloudKey,
        fileSize: BigInt(data.fileSize),
        status: data.status === 'uploaded' ? 'UPLOADED' : 'PENDING',
        expiresAt: new Date(data.retentionUntil)
      }
    })

    return backup.id
  } catch (error) {
    console.error('Error creating backup record:', error)
    throw error
  }
}