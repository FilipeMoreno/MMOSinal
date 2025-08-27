import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const licenses = await prisma.license.findMany({
      where: { userId: session.user.id },
      include: {
        activations: {
          orderBy: { activatedAt: 'desc' }
        },
        school: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    const formattedLicenses = licenses.map(license => ({
      id: license.id,
      key: `MM-${license.type}-${license.id.slice(-8).toUpperCase()}`,
      type: license.type.toLowerCase(),
      status: license.status.toLowerCase(),
      maxActivations: license.maxDevices,
      activations: license.activations.length,
      expiresAt: license.validUntil,
      createdAt: license.createdAt,
      features: license.features,
      school: license.school?.name,
      devices: license.activations.map(activation => ({
        id: activation.id,
        name: activation.deviceName || 'Dispositivo Desconhecido',
        deviceId: activation.deviceId,
        activatedAt: activation.activatedAt,
        lastUsed: activation.lastSeen,
        status: 'active'
      })),
      lastUsed: license.activations.length > 0 
        ? license.activations[0].lastSeen 
        : null
    }))

    return NextResponse.json({
      licenses: formattedLicenses,
      stats: {
        total: licenses.length,
        active: licenses.filter(l => l.status === 'ACTIVE').length,
        expired: licenses.filter(l => l.status === 'EXPIRED').length,
        totalActivations: licenses.reduce((sum, l) => sum + l.activations.length, 0)
      }
    })
  } catch (error) {
    console.error('Get licenses error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}