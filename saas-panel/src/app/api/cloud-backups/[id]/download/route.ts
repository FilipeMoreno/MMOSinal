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

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Validate license token
    const authHeader = headers().get('authorization')
    const deviceIdHeader = headers().get('x-device-id')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Invalid authorization' }, { status: 401 })
    }

    const licenseToken = authHeader.replace('Bearer ', '')
    console.log('📥 Download request - License:', licenseToken.substring(0, 10) + '...', 'DeviceId:', deviceIdHeader)
    
    const userInfo = await validateLicenseToken(licenseToken, deviceIdHeader)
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

    // Generate presigned download URL
    const getCommand = new GetObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET!,
      Key: backup.fileUrl,
      ResponseContentDisposition: `attachment; filename="${backup.name}"`
    })

    const downloadUrl = await getSignedUrl(r2Client, getCommand, {
      expiresIn: 3600 // 1 hour
    })

    // Update download stats
    await prisma.cloudBackup.update({
      where: { id: backupId },
      data: {
        updatedAt: new Date()
      }
    })

    return NextResponse.json({
      downloadUrl,
      expiresIn: 3600,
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

async function validateLicenseToken(token: string, deviceId?: string) {
  try {
    console.log('🔍 Validating license token:', token.substring(0, 10) + '...', 'deviceId:', deviceId)
    
    // First, try to find activation with both licenseKey and deviceId
    if (deviceId) {
      const activationWithDevice = await prisma.licenseActivation.findFirst({
        where: {
          deviceId: deviceId,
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

      if (activationWithDevice) {
        console.log('✅ Found activation with deviceId:', activationWithDevice.deviceId)
        return {
          userId: activationWithDevice.license.userId,
          licenseId: activationWithDevice.license.id,
          deviceId: activationWithDevice.deviceId
        }
      }
      
      console.log('⚠️ No activation found for deviceId, trying to create one...')
      
      // Try to find the license and create activation for this device
      const license = await prisma.license.findFirst({
        where: { 
          key: token,
          status: 'ACTIVE'
        },
        include: {
          user: true
        }
      })

      if (license) {
        console.log('🔧 Creating new activation for deviceId:', deviceId)
        
        // Create new activation for this device
        const newActivation = await prisma.licenseActivation.create({
          data: {
            licenseId: license.id,
            deviceId: deviceId,
            deviceName: 'MMOSinal Desktop',
            activatedAt: new Date(),
            lastSeen: new Date()
          },
          include: {
            license: {
              include: {
                user: true
              }
            }
          }
        })

        console.log('✅ Created new activation:', newActivation.id)
        return {
          userId: newActivation.license.userId,
          licenseId: newActivation.license.id,
          deviceId: newActivation.deviceId
        }
      }
    }

    // Fallback: try any activation for this license key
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
      console.log('❌ No activation found for license key')
      return null
    }

    console.log('✅ Found fallback activation:', activation.deviceId)
    return {
      userId: activation.license.userId,
      licenseId: activation.license.id,
      deviceId: activation.deviceId
    }
  } catch (error) {
    console.error('Error validating license token:', error)
    return null
  }
}