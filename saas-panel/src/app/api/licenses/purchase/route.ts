import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { planType, userId } = await request.json()

    if (!planType || !userId) {
      return NextResponse.json(
        { error: 'Plan type and user ID are required' },
        { status: 400 }
      )
    }

    // Validate plan type
    if (!['BASIC', 'PREMIUM', 'PRO'].includes(planType)) {
      return NextResponse.json(
        { error: 'Invalid plan type' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Calculate license details based on plan
    const planDetails = {
      BASIC: { maxDevices: 1, duration: 30 },
      PREMIUM: { maxDevices: 3, duration: 30 },
      PRO: { maxDevices: 999, duration: 30 }
    }

    const details = planDetails[planType as keyof typeof planDetails]
    
    // Create license
    const license = await prisma.license.create({
      data: {
        userId,
        type: planType as any,
        status: 'ACTIVE',
        validUntil: new Date(Date.now() + (details.duration * 24 * 60 * 60 * 1000)),
        maxDevices: details.maxDevices,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    })

    // Generate license key (MM-TYPE-ID format)
    const licenseKey = `MM-${planType}-${license.id.slice(-8).toUpperCase()}`

    return NextResponse.json({
      success: true,
      license: {
        id: license.id,
        type: license.type,
        licenseKey,
        validUntil: license.validUntil,
        maxDevices: license.maxDevices
      }
    })

  } catch (error) {
    console.error('License purchase error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}