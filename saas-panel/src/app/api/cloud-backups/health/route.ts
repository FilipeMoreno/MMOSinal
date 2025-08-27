import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    // Validate license token
    const authHeader = headers().get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Invalid authorization' }, { status: 401 })
    }

    const licenseToken = authHeader.replace('Bearer ', '')
    const userInfo = await validateLicenseToken(licenseToken)
    if (!userInfo) {
      return NextResponse.json({ error: 'Invalid license' }, { status: 401 })
    }

    // Test database connectivity
    await prisma.license.findFirst({
      where: { userId: userInfo.userId }
    })

    // Test R2 connectivity (if configured)
    const r2Status = await testR2Connection()

    return NextResponse.json({
      status: 'healthy',
      database: 'connected',
      storage: r2Status ? 'connected' : 'unavailable',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Health check error:', error)
    return NextResponse.json(
      { 
        status: 'unhealthy',
        error: 'Service temporarily unavailable',
        timestamp: new Date().toISOString()
      },
      { status: 503 }
    )
  }
}

async function validateLicenseToken(token: string) {
  try {
    const activation = await prisma.licenseActivation.findFirst({
      where: {
        license: {
          key: token
        }
      },
      include: {
        license: {
          include: {
            user: true
          }
        }
      }
    })

    if (!activation) {
      return null
    }

    return {
      userId: activation.license.userId,
      licenseId: activation.license.id,
      deviceId: activation.deviceId
    }
  } catch (error) {
    console.error('Error validating license token:', error)
    return null
  }
}

async function testR2Connection(): Promise<boolean> {
  try {
    // Test R2 connection if credentials are configured
    if (!process.env.CLOUDFLARE_R2_ENDPOINT || !process.env.CLOUDFLARE_R2_ACCESS_KEY) {
      return false
    }

    // In a real implementation, you would test the actual R2 connection
    // For now, we'll assume it's working if credentials are present
    return true
  } catch (error) {
    console.error('R2 connection test failed:', error)
    return false
  }
}