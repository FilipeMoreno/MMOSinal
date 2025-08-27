import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { email, password, source } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        licenses: {
          where: {
            status: 'ACTIVE'
          },
          include: {
            activations: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Email ou senha incorretos' },
        { status: 401 }
      )
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Email ou senha incorretos' },
        { status: 401 }
      )
    }

    // For desktop app, return user info and available licenses
    if (source === 'desktop') {
      const availableLicenses = user.licenses.map(license => ({
        id: license.id,
        name: license.type === 'BASIC' ? 'Básico' : license.type === 'PREMIUM' ? 'Premium' : 'Profissional',
        type: license.type,
        price: license.type === 'BASIC' ? 29.90 : license.type === 'PREMIUM' ? 49.90 : 79.90,
        features: license.type !== 'BASIC' ? ['basic', 'cloud_backup'] : ['basic'],
        maxDevices: license.maxDevices,
        duration: 'mensal',
        description: license.type === 'BASIC' ? 'Ideal para escolas pequenas' : 
                    license.type === 'PREMIUM' ? 'Para escolas médias' : 'Para grandes instituições',
        currentActivations: license.activations?.length || 0
      }))

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          token: 'desktop-session-' + user.id // Simple token for desktop
        },
        availableLicenses
      })
    }

    // For web app, just return success (NextAuth handles sessions)
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    })

  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}