import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { deviceId, licenseKey, lastHeartbeat } = await request.json()

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      )
    }

    // Find the activation record
    const activation = await prisma.licenseActivation.findFirst({
      where: {
        deviceId
      },
      include: {
        license: true
      }
    })

    if (!activation) {
      return NextResponse.json(
        { 
          status: 'inactive',
          error: 'License activation not found for this device' 
        },
        { status: 404 }
      )
    }

    // Verify license key matches if provided
    if (licenseKey) {
      const expectedKey = `MM-${activation.license.type}-${activation.license.id.slice(-8).toUpperCase()}`
      if (licenseKey !== expectedKey) {
        return NextResponse.json(
          { 
            status: 'inactive',
            error: 'License key mismatch' 
          },
          { status: 401 }
        )
      }
    }

    // Check if license is expired
    const now = new Date()
    const isExpired = activation.license.validUntil < now

    let status = 'active'
    if (isExpired) {
      status = 'expired'
    } else if (activation.license.status !== 'ACTIVE') {
      status = 'inactive'
    }

    // Update last seen timestamp to record heartbeat
    if (lastHeartbeat) {
      await prisma.licenseActivation.update({
        where: { id: activation.id },
        data: {
          lastSeen: new Date(lastHeartbeat)
        }
      })
    }

    return NextResponse.json({
      status,
      valid: status === 'active',
      license: {
        id: activation.license.id,
        type: activation.license.type,
        validUntil: activation.license.validUntil,
        features: activation.license.features
      },
      device: {
        deviceId: activation.deviceId,
        deviceName: activation.deviceName,
        activatedAt: activation.activatedAt,
        lastSeen: activation.lastSeen
      }
    })

  } catch (error) {
    console.error('License validation error:', error)
    return NextResponse.json(
      { 
        status: 'inactive',
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}