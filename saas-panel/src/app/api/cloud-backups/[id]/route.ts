import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const backupId = params.id

    // Verify backup exists and belongs to user
    const backup = await prisma.cloudBackup.findUnique({
      where: { id: backupId }
    })

    if (!backup) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    if (backup.userId !== userInfo.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Mark backup as deleted (soft delete)
    await prisma.cloudBackup.update({
      where: { id: backupId },
      data: {
        status: 'DELETED',
        updatedAt: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Backup deleted successfully'
    })

  } catch (error) {
    console.error('Delete backup error:', error)
    return NextResponse.json(
      { error: 'Failed to delete backup' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const backupId = params.id

    // Verify backup exists and belongs to user
    const backup = await prisma.cloudBackup.findUnique({
      where: { id: backupId }
    })

    if (!backup) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    if (backup.userId !== userInfo.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    if (backup.status !== 'UPLOADED') {
      return NextResponse.json({ 
        error: 'Backup not available for download' 
      }, { status: 400 })
    }

    // Generate download URL (temporary signed URL)
    const downloadUrl = generateTemporaryDownloadUrl(backup.fileUrl)

    // Update download stats
    await prisma.cloudBackup.update({
      where: { id: backupId },
      data: {
        updatedAt: new Date()
      }
    })

    return NextResponse.json({
      downloadUrl,
      expiresIn: 3600, // 1 hour
      fileName: backup.name,
      fileSize: Number(backup.fileSize)
    })

  } catch (error) {
    console.error('Generate download URL error:', error)
    return NextResponse.json(
      { error: 'Failed to generate download URL' },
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

function generateTemporaryDownloadUrl(fileUrl: string): string {
  // In a real implementation, this would generate a signed URL for R2
  // For now, we'll return a placeholder URL
  const timestamp = Date.now()
  const token = Buffer.from(`${fileUrl}:${timestamp}`).toString('base64url')
  
  return `${process.env.NEXTAUTH_URL}/api/cloud-backups/stream/${token}`
}