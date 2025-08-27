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

    // Get all users stats
    const usersStats = await prisma.user.groupBy({
      by: ['role'],
      _count: true
    })

    const totalUsers = usersStats.reduce((sum, u) => sum + u._count, 0)
    const adminUsers = usersStats.find(u => u.role === 'ADMIN')?._count || 0
    const regularUsers = usersStats.find(u => u.role === 'USER')?._count || 0

    // Get active users (users with sessions in the last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const activeUsers = await prisma.user.count({
      where: {
        sessions: {
          some: {
            createdAt: {
              gte: thirtyDaysAgo
            }
          }
        }
      }
    })

    // Get licenses stats
    const licensesStats = await prisma.license.groupBy({
      by: ['status', 'type'],
      _count: true
    })

    const totalLicenses = licensesStats.reduce((sum, l) => sum + l._count, 0)
    const activeLicenses = licensesStats
      .filter(l => l.status === 'ACTIVE')
      .reduce((sum, l) => sum + l._count, 0)
    const expiredLicenses = licensesStats
      .filter(l => l.status === 'EXPIRED')
      .reduce((sum, l) => sum + l._count, 0)

    // Get licenses expiring in 30 days
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)

    const expiringSoonLicenses = await prisma.license.count({
      where: {
        status: 'ACTIVE',
        validUntil: {
          lte: thirtyDaysFromNow
        }
      }
    })

    // Calculate growth (mock calculation for now)
    const lastMonthUsers = Math.floor(totalUsers * 0.9)
    const userGrowth = ((totalUsers - lastMonthUsers) / lastMonthUsers) * 100

    const lastMonthLicenses = Math.floor(totalLicenses * 0.92)
    const licenseGrowth = ((totalLicenses - lastMonthLicenses) / lastMonthLicenses) * 100

    // Get backups stats
    const backupsStats = await prisma.cloudBackup.aggregate({
      _count: true,
      _sum: {
        fileSize: true
      },
      where: {
        status: 'COMPLETED'
      }
    })

    const totalBackups = backupsStats._count || 0
    const totalStorageBytes = backupsStats._sum.fileSize || BigInt(0)
    const totalStorageGB = Number(totalStorageBytes) / (1024 * 1024 * 1024)

    // Get tickets stats
    const ticketsStats = await prisma.ticket.groupBy({
      by: ['status'],
      _count: true
    })

    const openTickets = ticketsStats.find(t => t.status === 'OPEN')?._count || 0
    const inProgressTickets = ticketsStats.find(t => t.status === 'IN_PROGRESS')?._count || 0
    const totalTickets = ticketsStats.reduce((sum, t) => sum + t._count, 0)

    // Get tickets resolved today
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const resolvedToday = await prisma.ticket.count({
      where: {
        status: 'RESOLVED',
        updatedAt: {
          gte: today,
          lt: tomorrow
        }
      }
    })

    // Calculate average response time (mock for now)
    const avgResponseTimeHours = 2.3

    // Get recent activity (last 10 events)
    const recentUsers = await prisma.user.findMany({
      take: 3,
      orderBy: { createdAt: 'desc' },
      select: { email: true, createdAt: true }
    })

    const recentTickets = await prisma.ticket.findMany({
      take: 2,
      orderBy: { createdAt: 'desc' },
      where: { priority: 'URGENT' },
      select: { title: true, createdAt: true, priority: true }
    })

    const recentActivity = [
      ...recentUsers.map(user => ({
        id: `user_${user.email}`,
        type: 'user_signup',
        message: `Novo usuário registrado: ${user.email}`,
        timestamp: user.createdAt.toISOString(),
        severity: 'info'
      })),
      ...recentTickets.map(ticket => ({
        id: `ticket_${ticket.title}`,
        type: 'support_ticket',
        message: `Novo chamado urgente: ${ticket.title}`,
        timestamp: ticket.createdAt.toISOString(),
        severity: 'error'
      }))
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10)

    // Mock revenue data (would come from payment processor)
    const monthlyRevenue = totalLicenses * 89.90 // Assuming average price
    const revenueGrowth = 15.2

    return NextResponse.json({
      users: {
        total: totalUsers,
        active: activeUsers,
        trial: 0, // Would need to track trial users
        paid: regularUsers,
        growth: userGrowth
      },
      licenses: {
        total: totalLicenses,
        active: activeLicenses,
        expired: expiredLicenses,
        expiringSoon: expiringSoonLicenses,
        growth: licenseGrowth
      },
      revenue: {
        monthly: monthlyRevenue,
        growth: revenueGrowth,
        mrr: monthlyRevenue
      },
      support: {
        openTickets: openTickets + inProgressTickets,
        resolvedToday: resolvedToday,
        avgResponseTime: `${avgResponseTimeHours}h`
      },
      system: {
        uptime: 99.9, // Would come from monitoring system
        backups: totalBackups,
        storageUsed: `${totalStorageGB.toFixed(1)} GB`
      },
      recentActivity
    })
  } catch (error) {
    console.error('Admin stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}