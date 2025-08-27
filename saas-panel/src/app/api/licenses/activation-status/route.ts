import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const deviceId = searchParams.get('deviceId')
    const checkAuth = searchParams.get('auth') !== 'false'

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      )
    }

    // For desktop app polling, skip auth requirement
    if (checkAuth) {
      const session = await getServerSession(authOptions)
      if (!session?.user?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    // Find the most recent activation for this device
    const activation = await prisma.licenseActivation.findFirst({
      where: {
        deviceId
      },
      include: {
        license: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        activatedAt: 'desc'
      }
    })

    if (!activation) {
      return NextResponse.json({
        hasActivation: false,
        synced: false,
        found: false,
        message: 'No license activation found for this device'
      })
    }

    // Check if license is still valid
    const isValid = activation.license.status === 'ACTIVE' && 
                   activation.license.validUntil > new Date()

    if (!isValid) {
      return NextResponse.json({
        hasActivation: true,
        synced: true,
        found: true,
        isValid: false,
        status: activation.license.status === 'ACTIVE' ? 'expired' : 'inactive',
        message: 'License activation found but is not valid'
      })
    }

    // Check if the device has "checked in" recently (for web UI)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    const recentlyUpdated = activation.lastSeen > fiveMinutesAgo

    // Return activation details in format compatible with desktop app
    const response = {
      hasActivation: true,
      synced: recentlyUpdated,
      found: true,
      isValid: true,
      status: 'active',
      lastSeen: activation.lastSeen,
      activatedAt: activation.activatedAt,
      message: recentlyUpdated 
        ? 'Device synchronized successfully'
        : 'Waiting for device to sync...',
      license: {
        id: activation.license.id,
        userId: activation.license.userId,
        key: `MM-${activation.license.type}-${activation.license.id.slice(-8).toUpperCase()}`,
        licenseKey: `MM-${activation.license.type}-${activation.license.id.slice(-8).toUpperCase()}`,
        expiresAt: activation.license.validUntil,
        features: activation.license.type !== 'BASIC' ? ['basic', 'cloud_backup'] : ['basic']
      },
      device: {
        deviceId: activation.deviceId,
        deviceName: activation.deviceName,
        activatedAt: activation.activatedAt,
        lastSeen: activation.lastSeen
      },
      userAccount: activation.license.user,
      // Include R2 config if license supports cloud backup
      r2Config: activation.license.type !== 'BASIC' ? {
        accountId: process.env.CLOUDFLARE_R2_ACCOUNT_ID,
        accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
        bucketName: process.env.CLOUDFLARE_R2_BUCKET_NAME,
        endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Activation status error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}