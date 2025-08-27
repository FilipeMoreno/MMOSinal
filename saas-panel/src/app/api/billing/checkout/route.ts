import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Plan configuration
const PLANS = {
  basic: {
    name: 'Básico',
    price: 49.90,
    maxDevices: 1,
    type: 'BASIC'
  },
  premium: {
    name: 'Premium', 
    price: 99.90,
    maxDevices: 3,
    type: 'PREMIUM'
  },
  enterprise: {
    name: 'Enterprise',
    price: 199.90,
    maxDevices: 10,
    type: 'ENTERPRISE'
  }
} as const

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { planId, returnUrl } = await request.json()

    if (!planId || !PLANS[planId as keyof typeof PLANS]) {
      return NextResponse.json(
        { error: 'Invalid plan selected' },
        { status: 400 }
      )
    }

    const plan = PLANS[planId as keyof typeof PLANS]

    // In development mode, create license directly (fake checkout)
    if (process.env.NODE_ENV === 'development') {
      // Generate a unique license key
      const licenseKey = `MMO-${plan.type}-${Date.now()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`
      
      // Create license for the user
      const license = await prisma.license.create({
        data: {
          key: licenseKey,
          userId: session.user.id,
          type: plan.type as any,
          status: 'ACTIVE',
          validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          maxDevices: plan.maxDevices,
          features: {
            cloudBackup: plan.type !== 'BASIC',
            prioritySupport: plan.type !== 'BASIC',
            customBranding: plan.type === 'ENTERPRISE',
            multipleZones: plan.type === 'ENTERPRISE'
          }
        }
      })

      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 2000))

      return NextResponse.json({
        success: true,
        licenseId: license.id,
        message: 'License created successfully (development mode)',
        returnUrl
      })
    }

    // In production, this would integrate with Stripe or other payment provider
    // For now, return an error indicating production setup is needed
    return NextResponse.json({
      error: 'Production checkout not implemented. Please integrate with Stripe or other payment provider.',
      checkoutUrl: null
    }, { status: 501 })

  } catch (error) {
    console.error('Checkout error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}