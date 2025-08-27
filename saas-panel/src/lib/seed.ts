import bcrypt from 'bcrypt'
import { prisma } from '@/lib/prisma'

async function seed() {
  console.log('Starting database seed...')

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@mmosinal.com' },
    update: {},
    create: {
      email: 'admin@mmosinal.com',
      name: 'Administrador',
      password: adminPassword,
      role: 'ADMIN'
    }
  })

  // Create demo user
  const userPassword = await bcrypt.hash('password123', 10)
  const user = await prisma.user.upsert({
    where: { email: 'user@mmosinal.com' },
    update: {},
    create: {
      email: 'user@mmosinal.com',
      name: 'Usuário Demo',
      password: userPassword,
      role: 'USER'
    }
  })

  // Create demo school
  const school = await prisma.school.upsert({
    where: { id: 'demo-school' },
    update: {},
    create: {
      id: 'demo-school',
      name: 'Escola Municipal Demo',
      address: 'Rua das Flores, 123',
      phone: '(11) 99999-9999',
      email: 'contato@escolademo.edu.br',
      userId: user.id
    }
  })

  // Create demo license
  const license = await prisma.license.create({
    data: {
      userId: user.id,
      type: 'BASIC',
      status: 'ACTIVE',
      validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
      maxDevices: 3,
      features: {
        cloudBackup: true,
        remoteSupport: false,
        analytics: false
      }
    }
  })

  // Link school to license
  await prisma.school.update({
    where: { id: school.id },
    data: { licenseId: license.id }
  })

  console.log('Database seeded successfully!')
  console.log('Demo credentials:')
  console.log('Admin: admin@mmosinal.com / admin123')
  console.log('User: user@mmosinal.com / password123')
}

seed()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })