import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6)
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, password, source } = body

    // Validate required fields
    const validation = registerSchema.parse({ name, email, password })

    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'Usuário já existe com este email' },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(validation.password, 10)

    const user = await prisma.user.create({
      data: {
        name: validation.name,
        email: validation.email,
        password: hashedPassword,
        role: 'USER'
      },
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
        message: 'Conta criada com sucesso',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          token: 'desktop-session-' + user.id // Simple token for desktop
        },
        availableLicenses
      })
    }

    // For web app, just return success
    return NextResponse.json({
      message: 'Usuário criado com sucesso',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Dados inválidos', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}