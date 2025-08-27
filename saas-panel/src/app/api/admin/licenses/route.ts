import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const search = url.searchParams.get('search')
    const status = url.searchParams.get('status')
    const type = url.searchParams.get('type')

    const whereClause: any = {}

    if (search) {
      whereClause.OR = [
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { school: { name: { contains: search, mode: 'insensitive' } } },
        { id: { contains: search, mode: 'insensitive' } }
      ]
    }

    if (status && status !== 'all') {
      if (status === 'expiring') {
        // Licenses expiring in 30 days
        const thirtyDaysFromNow = new Date()
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
        
        whereClause.AND = [
          { status: 'ACTIVE' },
          { validUntil: { lte: thirtyDaysFromNow } },
          { validUntil: { gt: new Date() } }
        ]
      } else {
        whereClause.status = status
      }
    }

    if (type && type !== 'all') {
      whereClause.type = type
    }

    const licenses = await prisma.license.findMany({
      where: whereClause,
      select: {
        id: true,
        type: true,
        status: true,
        validUntil: true,
        maxDevices: true,
        createdAt: true,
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
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(licenses)
  } catch (error) {
    console.error('Admin licenses fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { userId, type = 'BASIC', validUntil, maxDevices = 1 } = body

    if (!userId || !validUntil) {
      return NextResponse.json(
        { error: 'userId and validUntil are required' },
        { status: 400 }
      )
    }

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Create license
    const license = await prisma.license.create({
      data: {
        userId,
        type,
        validUntil: new Date(validUntil),
        maxDevices,
        features: {}
      },
      select: {
        id: true,
        type: true,
        status: true,
        validUntil: true,
        maxDevices: true,
        createdAt: true,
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

    return NextResponse.json(license, { status: 201 })
  } catch (error) {
    console.error('Admin license creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}