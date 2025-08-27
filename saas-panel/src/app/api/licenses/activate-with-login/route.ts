import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { 
      email, 
      password, 
      licenseKey, 
      deviceId, 
      deviceInfo 
    } = await request.json()

    if (!email || !password || !deviceId) {
      return NextResponse.json(
        { error: 'Email, password and device ID are required' },
        { status: 400 }
      )
    }

    // Authenticate user
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Email ou senha incorretos' },
        { status: 401 }
      )
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Email ou senha incorretos' },
        { status: 401 }
      )
    }

    // Check if device is already activated
    const existingActivation = await prisma.licenseActivation.findFirst({
      where: { deviceId }
    })

    if (existingActivation) {
      return NextResponse.json(
        { error: 'Este dispositivo já possui uma licença ativa. Desative a licença atual antes de ativar uma nova.' },
        { status: 400 }
      )
    }

    let license
    
    if (licenseKey) {
      // Find specific license by key
      const licenseKeyParts = licenseKey.split('-')
      if (licenseKeyParts.length === 3 && licenseKeyParts[0] === 'MM') {
        const licenseType = licenseKeyParts[1]
        const licenseIdSuffix = licenseKeyParts[2]
        
        license = await prisma.license.findFirst({
          where: {
            userId: user.id,
            status: 'ACTIVE',
            type: licenseType as any,
            id: {
              endsWith: licenseIdSuffix.toLowerCase()
            }
          },
          include: {
            activations: true
          }
        })
      }

      if (!license) {
        return NextResponse.json(
          { error: 'Licença não encontrada ou inválida. Verifique a chave da licença.' },
          { status: 404 }
        )
      }
    } else {
      // Find any available license with available slots
      const allLicenses = await prisma.license.findMany({
        where: {
          userId: user.id,
          status: 'ACTIVE'
        },
        include: {
          activations: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      })
      
      license = allLicenses.find(l => l.activations.length < l.maxDevices) || null
      
      if (!license) {
        return NextResponse.json(
          { error: 'Nenhuma licença disponível encontrada. Adquira uma licença primeiro ou verifique se não atingiu o limite de ativações.' },
          { status: 404 }
        )
      }
    }

    // Check activation limit
    const currentActivations = license.activations?.length || 0
    if (currentActivations >= license.maxDevices) {
      return NextResponse.json(
        { error: 'Limite de ativações da licença atingido. Desative um dispositivo ou adquira uma nova licença.' },
        { status: 400 }
      )
    }

    // Create activation
    const activation = await prisma.licenseActivation.create({
      data: {
        licenseId: license.id,
        deviceId,
        deviceName: deviceInfo?.deviceName || deviceInfo?.hostname || 'Unknown Device',
        activatedAt: new Date(),
        lastSeen: new Date()
      }
    })

    // Return activation data
    const response = {
      success: true,
      license: {
        id: license.id,
        userId: user.id,
        key: `MM-${license.type}-${license.id.slice(-8).toUpperCase()}`,
        licenseKey: `MM-${license.type}-${license.id.slice(-8).toUpperCase()}`,
        expiresAt: license.validUntil,
        features: license.type !== 'BASIC' ? ['basic', 'cloud_backup'] : ['basic']
      },
      userAccount: {
        id: user.id,
        email: user.email,
        name: user.name
      },
      // Include R2 config if license supports cloud backup
      r2Config: license.type !== 'BASIC' ? {
        accountId: process.env.CLOUDFLARE_R2_ACCOUNT_ID,
        accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
        bucketName: process.env.CLOUDFLARE_R2_BUCKET_NAME,
        endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('License activation with login error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}