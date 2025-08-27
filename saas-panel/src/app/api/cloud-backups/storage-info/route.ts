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

    // Calculate storage usage
    const storageResult = await prisma.cloudBackup.aggregate({
      where: {
        userId: userInfo.userId,
        status: {
          in: ['PENDING', 'UPLOADED', 'PROCESSING']
        }
      },
      _sum: {
        fileSize: true
      },
      _count: true
    })

    const usedStorage = Number(storageResult._sum.fileSize || 0)
    const backupCount = storageResult._count
    
    // Get storage limit based on license
    const storageLimit = await getUserStorageLimit(userInfo.userId)

    return NextResponse.json({
      used: usedStorage,
      limit: storageLimit,
      backupCount,
      usagePercent: (usedStorage / storageLimit) * 100
    })

  } catch (error) {
    console.error('Storage info error:', error)
    return NextResponse.json(
      { error: 'Failed to get storage info' },
      { status: 500 }
    )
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