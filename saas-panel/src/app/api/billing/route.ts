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

    // Get user's licenses
    const licenses = await prisma.license.findMany({
      where: { userId: session.user.id },
      include: {
        activations: true,
        school: true
      }
    })

    // Get user's storage usage
    const storageStats = await prisma.cloudBackup.aggregate({
      where: { userId: session.user.id },
      _sum: { fileSize: true },
      _count: true
    })

    // Calculate billing info based on licenses
    const activeLicense = licenses.find(l => l.status === 'ACTIVE')
    
    const billingData = {
      subscription: {
        plan: activeLicense?.type || 'FREE',
        status: activeLicense ? 'active' : 'inactive',
        validUntil: activeLicense?.validUntil || null,
        price: getPlanPrice(activeLicense?.type || 'FREE'),
        currency: 'BRL',
        interval: 'month',
        features: activeLicense?.features || {}
      },
      usage: {
        licenses: {
          used: licenses.length,
          included: activeLicense?.maxDevices || 1,
          activations: licenses.reduce((sum, l) => sum + l.activations.length, 0)
        },
        storage: {
          used: Number(storageStats._sum.fileSize || 0) / (1024 * 1024 * 1024), // Convert to GB
          included: getStorageLimit(activeLicense?.type || 'FREE'),
          backups: storageStats._count || 0
        }
      },
      invoices: [
        // Mock invoices - in a real app, these would come from Stripe or payment provider
        {
          id: 'inv_001',
          date: new Date().toISOString(),
          amount: getPlanPrice(activeLicense?.type || 'FREE'),
          status: 'paid',
          period: {
            start: activeLicense?.createdAt || new Date(),
            end: activeLicense?.validUntil || new Date()
          }
        }
      ]
    }

    return NextResponse.json(billingData)
  } catch (error) {
    console.error('Get billing error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function getPlanPrice(plan: string): number {
  switch (plan) {
    case 'BASIC':
      return 49.90
    case 'PREMIUM':
      return 99.90
    case 'ENTERPRISE':
      return 199.90
    default:
      return 0
  }
}

function getStorageLimit(plan: string): number {
  switch (plan) {
    case 'BASIC':
      return 5 // GB
    case 'PREMIUM':
      return 20 // GB
    case 'ENTERPRISE':
      return 100 // GB
    default:
      return 1 // GB
  }
}