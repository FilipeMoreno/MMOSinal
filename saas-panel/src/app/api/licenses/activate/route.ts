import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Handle both activation token format (from desktop app) and direct activation
    let deviceId, deviceName, licenseKey, activationToken, deviceInfo
    
    if (body.activationToken) {
      // Desktop app activation format
      ({ deviceId, activationToken, deviceInfo } = body)
      deviceName = deviceInfo?.deviceName || deviceInfo?.hostname || 'Unknown Device'
    } else {
      // Direct web activation format  
      ({ deviceId, deviceName, licenseKey } = body)
    }

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      )
    }

    // For activation token flow, we need to verify the token and get user session
    let session, userId
    if (activationToken) {
      // Parse activation token to get user info (format: user_id:device_id:timestamp:signature)
      try {
        const tokenParts = Buffer.from(activationToken, 'base64').toString().split(':')
        if (tokenParts.length >= 2) {
          userId = tokenParts[0]
        } else {
          return NextResponse.json(
            { error: 'Invalid activation token format' },
            { status: 400 }
          )
        }
      } catch (error) {
        return NextResponse.json(
          { error: 'Invalid activation token' },
          { status: 400 }
        )
      }
    } else {
      // Web activation - requires user session
      session = await getServerSession(authOptions)
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      userId = session.user.id
    }

    if (!deviceName) {
      deviceName = 'Unknown Device'
    }

    // Check if device is already activated
    const existingActivation = await prisma.licenseActivation.findFirst({
      where: {
        deviceId
      }
    })

    if (existingActivation) {
      return NextResponse.json(
        { error: 'Este dispositivo já possui uma licença ativa. Desative a licença atual antes de ativar uma nova.' },
        { status: 400 }
      )
    }

    let license
    if (licenseKey) {
      // Find specific license by key (using generated format MM-TYPE-ID)
      const licenseKeyParts = licenseKey.split('-')
      if (licenseKeyParts.length === 3 && licenseKeyParts[0] === 'MM') {
        const licenseType = licenseKeyParts[1]
        const licenseIdSuffix = licenseKeyParts[2]
        
        license = await prisma.license.findFirst({
          where: {
            userId,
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
      // Find any available license for the user that has available slots
      const allLicenses = await prisma.license.findMany({
        where: {
          userId,
          status: 'ACTIVE'
        },
        include: {
          activations: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      })
      
      // Find first license with available activations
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

    // Generate activation code
    const activationCode = `${license.type}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`

    // Create activation record
    const activation = await prisma.licenseActivation.create({
      data: {
        licenseId: license.id,
        deviceId,
        deviceName,
        activatedAt: new Date(),
        lastSeen: new Date()
      }
    })

    // No need to update license directly since activations are tracked in separate table

    // Get user account info for the response
    const userAccount = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true
      }
    })

    // Return activation data (format compatible with desktop app)
    const response = {
      success: true,
      license: {
        id: license.id,
        userId,
        key: `MM-${license.type}-${license.id.slice(-8).toUpperCase()}`,
        licenseKey: `MM-${license.type}-${license.id.slice(-8).toUpperCase()}`,
        expiresAt: license.validUntil,
        features: license.type !== 'BASIC' ? ['basic', 'cloud_backup'] : ['basic']
      },
      userAccount,
      // Include R2 config if license supports cloud backup
      r2Config: license.type !== 'BASIC' ? {
        // These would come from environment variables
        accountId: process.env.CLOUDFLARE_R2_ACCOUNT_ID,
        accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
        bucketName: process.env.CLOUDFLARE_R2_BUCKET_NAME,
        endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
      } : null
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('License activation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}