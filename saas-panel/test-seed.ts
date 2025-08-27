import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Create test user
  const user = await prisma.user.create({
    data: {
      email: 'test@example.com',
      name: 'Test User',
      password: 'hashedpassword123',
      role: 'USER'
    }
  })

  // Create TRIAL license
  const trialLicense = await prisma.license.create({
    data: {
      key: 'TRIAL',
      userId: user.id,
      type: 'TRIAL',
      status: 'ACTIVE',
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      maxDevices: 1,
      features: ['basic']
    }
  })

  // Create license activation for trial
  await prisma.licenseActivation.create({
    data: {
      licenseId: trialLicense.id,
      deviceId: '3b1a8cf3db9816b1', // Device ID from error
      deviceName: 'Test Device',
      lastSeen: new Date()
    }
  })

  console.log('Test data created successfully')
  console.log('User:', user.email)
  console.log('Trial License Key:', trialLicense.key)
  console.log('Device ID:', '3b1a8cf3db9816b1')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })