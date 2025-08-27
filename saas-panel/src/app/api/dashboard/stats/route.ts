import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Get user's licenses count
    const licensesStats = await prisma.license.findMany({
      where: { userId },
      include: {
        activations: true,
        school: true
      }
    })

    // Get user's backups count and size
    const backupsStats = await prisma.cloudBackup.aggregate({
      where: { userId },
      _count: true,
      _sum: {
        fileSize: true
      }
    })

    // Get user's tickets stats
    const ticketsStats = await prisma.ticket.groupBy({
      by: ['status'],
      where: { userId },
      _count: true
    })

    // Get latest backup
    const latestBackup = await prisma.cloudBackup.findFirst({
      where: { userId },
      orderBy: { uploadedAt: 'desc' },
      select: { uploadedAt: true }
    })

    // Calculate stats
    const activeLicenses = licensesStats.filter(l => l.status === 'ACTIVE').length
    const totalLicenses = licensesStats.length
    const backupsCount = backupsStats._count || 0
    const totalBackupSize = backupsStats._sum.fileSize || BigInt(0)
    
    // Convert bytes to GB for display
    const totalSizeGB = Number(totalBackupSize) / (1024 * 1024 * 1024)
    const totalSizeFormatted = totalSizeGB > 0 ? `${totalSizeGB.toFixed(1)} GB` : '0 GB'

    const openTickets = ticketsStats.find(t => t.status === 'OPEN')?._count || 0
    const totalTickets = ticketsStats.reduce((sum, t) => sum + t._count, 0)

    return NextResponse.json({
      licenses: {
        active: activeLicenses,
        total: totalLicenses,
        details: licensesStats.map(license => ({
          id: license.id,
          type: license.type,
          status: license.status,
          validUntil: license.validUntil,
          activations: license.activations.length,
          maxDevices: license.maxDevices,
          school: license.school?.name
        }))
      },
      backups: {
        count: backupsCount,
        totalSize: totalSizeFormatted,
        lastBackup: latestBackup?.uploadedAt || null
      },
      tickets: {
        open: openTickets,
        total: totalTickets
      }
    })
  } catch (error) {
    console.error('Dashboard stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}