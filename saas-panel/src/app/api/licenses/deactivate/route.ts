import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { activationId } = await request.json()

    if (!activationId) {
      return NextResponse.json(
        { error: 'Activation ID is required' },
        { status: 400 }
      )
    }

    // Find the activation and verify ownership
    const activation = await prisma.licenseActivation.findFirst({
      where: {
        id: activationId,
        license: {
          userId: session.user.id
        }
      },
      include: {
        license: true
      }
    })

    if (!activation) {
      return NextResponse.json(
        { error: 'Activation not found or access denied' },
        { status: 404 }
      )
    }

    // Delete the activation
    await prisma.licenseActivation.delete({
      where: { id: activationId }
    })

    return NextResponse.json({
      success: true,
      message: 'Device deactivated successfully',
      deviceId: activation.deviceId,
      deviceName: activation.deviceName
    })

  } catch (error) {
    console.error('Deactivation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { deviceId } = await request.json()

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      )
    }

    // Find and deactivate by deviceId
    const activation = await prisma.licenseActivation.findFirst({
      where: {
        deviceId,
        license: {
          userId: session.user.id
        }
      },
      include: {
        license: true
      }
    })

    if (!activation) {
      return NextResponse.json(
        { error: 'Device activation not found' },
        { status: 404 }
      )
    }

    // Delete the activation
    await prisma.licenseActivation.delete({
      where: { id: activation.id }
    })

    return NextResponse.json({
      success: true,
      message: 'Device deactivated successfully',
      deviceId: activation.deviceId,
      deviceName: activation.deviceName
    })

  } catch (error) {
    console.error('Deactivation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}