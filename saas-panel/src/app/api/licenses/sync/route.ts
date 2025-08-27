import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { deviceId, licenseKey, action } = await request.json()

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      )
    }

    // Find the activation record
    let activation = await prisma.licenseActivation.findFirst({
      where: {
        deviceId
      },
      include: {
        license: true
      }
    })

    if (!activation) {
      return NextResponse.json(
        { error: 'Activation not found' },
        { status: 404 }
      )
    }

    // Update the lastSeen timestamp to indicate the device has synced
    activation = await prisma.licenseActivation.update({
      where: { id: activation.id },
      data: {
        lastSeen: new Date()
      },
      include: {
        license: true
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Device sync recorded successfully',
      activation: {
        deviceId: activation.deviceId,
        deviceName: activation.deviceName,
        licenseKey: `MM-${activation.license.type}-${activation.license.id.slice(-8).toUpperCase()}`,
        validUntil: activation.license.validUntil,
        syncedAt: activation.lastSeen
      }
    })

  } catch (error) {
    console.error('Device sync error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET method for checking license status
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const deviceId = searchParams.get('deviceId')

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      )
    }

    const activation = await prisma.licenseActivation.findFirst({
      where: {
        deviceId
      },
      include: {
        license: true
      }
    })

    if (!activation) {
      return NextResponse.json({
        hasActivation: false,
        message: 'No activation found for this device'
      })
    }

    // Check if license is still valid
    const isValid = activation.license.status === 'ACTIVE' && 
                   activation.license.validUntil > new Date()

    return NextResponse.json({
      hasActivation: true,
      isValid,
      activation: {
        deviceId: activation.deviceId,
        deviceName: activation.deviceName,
        licenseKey: `MM-${activation.license.type}-${activation.license.id.slice(-8).toUpperCase()}`,
        licenseType: activation.license.type,
        validUntil: activation.license.validUntil,
        features: activation.license.features,
        activatedAt: activation.activatedAt,
        lastSeen: activation.lastSeen
      }
    })

  } catch (error) {
    console.error('License check error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}