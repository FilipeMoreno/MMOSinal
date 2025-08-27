import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

interface Params {
  id: string
}

export async function GET(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const license = await prisma.license.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        type: true,
        status: true,
        validUntil: true,
        maxDevices: true,
        features: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        },
        school: {
          select: {
            id: true,
            name: true
          }
        },
        activations: {
          select: {
            id: true,
            deviceId: true,
            deviceName: true,
            activatedAt: true,
            lastSeen: true
          },
          orderBy: { activatedAt: 'desc' }
        },
        _count: {
          select: {
            activations: true
          }
        }
      }
    })

    if (!license) {
      return NextResponse.json({ error: 'License not found' }, { status: 404 })
    }

    return NextResponse.json(license)
  } catch (error) {
    console.error('Admin license fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { type, status, validUntil, maxDevices, features } = body

    const updateData: any = {}
    
    if (type !== undefined) {
      if (!['BASIC', 'PREMIUM', 'ENTERPRISE'].includes(type)) {
        return NextResponse.json(
          { error: 'Invalid license type' },
          { status: 400 }
        )
      }
      updateData.type = type
    }
    
    if (status !== undefined) {
      if (!['ACTIVE', 'EXPIRED', 'SUSPENDED', 'CANCELLED'].includes(status)) {
        return NextResponse.json(
          { error: 'Invalid license status' },
          { status: 400 }
        )
      }
      updateData.status = status
    }
    
    if (validUntil !== undefined) updateData.validUntil = new Date(validUntil)
    if (maxDevices !== undefined) updateData.maxDevices = maxDevices
    if (features !== undefined) updateData.features = features

    const license = await prisma.license.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        type: true,
        status: true,
        validUntil: true,
        maxDevices: true,
        features: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        },
        school: {
          select: {
            id: true,
            name: true
          }
        },
        _count: {
          select: {
            activations: true
          }
        }
      }
    })

    return NextResponse.json(license)
  } catch (error) {
    console.error('Admin license update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if license exists
    const license = await prisma.license.findUnique({
      where: { id: params.id }
    })

    if (!license) {
      return NextResponse.json({ error: 'License not found' }, { status: 404 })
    }

    // Delete license (cascade will handle related records)
    await prisma.license.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'License deleted successfully' })
  } catch (error) {
    console.error('Admin license deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}