import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { deviceId, licenseKey } = body

    if (!deviceId || !licenseKey) {
      return NextResponse.json(
        { error: 'deviceId and licenseKey are required' },
        { status: 400 }
      )
    }

    // Find the license activation by deviceId and licenseKey
    const activation = await prisma.licenseActivation.findFirst({
      where: {
        deviceId,
        license: {
          key: licenseKey
        }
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
      }
    })

    if (!activation) {
      console.log(deviceId)
      console.log(licenseKey)
      return NextResponse.json(
        { error: 'License not found or not activated for this device' },
        { status: 404 }
      )
    }

    const license = activation.license

    // Update last seen timestamp
    await prisma.licenseActivation.update({
      where: { id: activation.id },
      data: { lastSeen: new Date() }
    })

    // Check if license is expired
    const now = new Date()
    const isExpired = license.validUntil && license.validUntil < now

    // Determine current status
    let currentStatus = license.status
    if (isExpired && currentStatus === 'ACTIVE') {
      // Update status to expired
      await prisma.license.update({
        where: { id: license.id },
        data: { status: 'EXPIRED' }
      })
      currentStatus = 'EXPIRED'
    }

    return NextResponse.json({
      license: {
        id: license.id,
        key: license.key,
        status: currentStatus.toLowerCase(),
        expiresAt: license.validUntil?.toISOString() || null,
        features: license.features || ['basic'],
        type: license.type.toLowerCase(),
        maxDevices: license.maxDevices
      },
      user: {
        id: license.user.id,
        email: license.user.email,
        name: license.user.name
      },
      activation: {
        id: activation.id,
        deviceId: activation.deviceId,
        deviceName: activation.deviceName,
        activatedAt: activation.activatedAt.toISOString(),
        lastSeen: activation.lastSeen?.toISOString() || null
      }
    })
  } catch (error) {
    console.error('License status check error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}