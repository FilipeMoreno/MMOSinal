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
        originalFileSize: backup.originalFileSize,
        uploadedAt: backup.uploadedAt,
        uploadCompletedAt: backup.uploadCompletedAt,
        expiresAt: backup.expiresAt,
        downloadUrl: backup.downloadUrl,
        status: backup.status.toLowerCase(),
        backupHash: backup.backupHash,
        deviceId: backup.deviceId,
        appVersion: backup.appVersion,
        compressionRatio: backup.compressionRatio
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
      originalFileSize: Number(backup.originalFileSize || backup.fileSize),
      uploadedAt: backup.uploadedAt?.toISOString() || new Date().toISOString(),
      uploadCompletedAt: backup.uploadCompletedAt?.toISOString() || null,
      expiresAt: backup.expiresAt?.toISOString() || null,
      downloadUrl: backup.fileUrl,
      status: backup.status,
      backupHash: backup.backupHash || null,
      deviceId: backup.deviceId || null,
      appVersion: backup.appVersion || null,
      compressionRatio: backup.compressionRatio || null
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