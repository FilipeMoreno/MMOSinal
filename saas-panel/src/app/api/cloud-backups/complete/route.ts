import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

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

    console.log('Completing backup:', { backupId, actualFileSize, hasHash: !!backupHash })

    // Get current backup info to calculate compression
    const currentBackup = await prisma.cloudBackup.findUnique({
      where: { id: backupId }
    })

    if (!currentBackup) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    // Calculate compression ratio
    const originalSize = Number(currentBackup.originalFileSize || currentBackup.fileSize)
    const compressedSize = actualFileSize || Number(currentBackup.fileSize)
    const compressionRatio = originalSize > 0 ? ((originalSize - compressedSize) / originalSize) * 100 : 0

    // Generate backup hash if not provided
    const finalHash = backupHash || `backup_${backupId}_${Date.now()}`

    // Update backup record to completed
    await updateBackupRecord(backupId, {
      status: 'UPLOADED',
      backupHash: finalHash,
      fileSize: actualFileSize || Number(currentBackup.fileSize),
      compressionRatio,
      uploadCompletedAt: new Date().toISOString(),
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

async function updateBackupRecord(backupId: string, data: any) {
  try {
    const updateData: any = {
      status: data.status,
      backupHash: data.backupHash,
      fileSize: BigInt(data.fileSize),
      updatedAt: new Date()
    }

    if (data.compressionRatio !== undefined) {
      updateData.compressionRatio = data.compressionRatio
    }

    if (data.uploadCompletedAt) {
      updateData.uploadCompletedAt = new Date(data.uploadCompletedAt)
    }

    if (data.retentionUntil) {
      updateData.retentionUntil = new Date(data.retentionUntil)
    }

    await prisma.cloudBackup.update({
      where: { id: backupId },
      data: updateData
    })

    console.log('Backup record updated successfully:', backupId)
  } catch (error) {
    console.error('Error updating backup record:', error)
    throw error
  }
}

async function updateUserStorageUsage(userId: string) {
  try {
    // Calculate total storage usage for the user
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

    const totalUsage = Number(result._sum.fileSize || 0)

    // Update user's cached storage usage (if you have such a field)
    // For now, we'll just log it as the calculation is done on-demand
    console.log(`User ${userId} total storage usage: ${totalUsage} bytes`)
    
  } catch (error) {
    console.error('Error updating user storage usage:', error)
    throw error
  }
}