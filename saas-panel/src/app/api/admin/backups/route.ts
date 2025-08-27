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

    const whereClause: any = {}

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { school: { name: { contains: search, mode: 'insensitive' } } }
      ]
    }

    if (status && status !== 'all') {
      whereClause.status = status
    }

    const backups = await prisma.cloudBackup.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        description: true,
        fileUrl: true,
        fileSize: true,
        status: true,
        uploadedAt: true,
        expiresAt: true,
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
        }
      },
      orderBy: { uploadedAt: 'desc' }
    })

    // Convert BigInt to string for JSON serialization
    const serializedBackups = backups.map(backup => ({
      ...backup,
      fileSize: backup.fileSize.toString()
    }))

    return NextResponse.json(serializedBackups)
  } catch (error) {
    console.error('Admin backups fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}