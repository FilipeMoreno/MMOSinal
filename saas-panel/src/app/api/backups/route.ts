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

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')

    const skip = (page - 1) * limit

    const [backups, total] = await Promise.all([
      prisma.cloudBackup.findMany({
        where: { userId: session.user.id },
        include: {
          school: {
            select: {
              name: true
            }
          }
        },
        orderBy: { uploadedAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.cloudBackup.count({
        where: { userId: session.user.id }
      })
    ])

    // Calculate total size
    const totalSize = await prisma.cloudBackup.aggregate({
      where: { userId: session.user.id },
      _sum: { fileSize: true }
    })

    return NextResponse.json({
      backups: backups.map(backup => ({
        id: backup.id,
        userId: backup.userId,
        schoolId: backup.schoolId,
        name: backup.name,
        description: backup.description,
        fileUrl: backup.fileUrl,
        fileSize: Number(backup.fileSize),
        originalFileSize: backup.originalFileSize ? Number(backup.originalFileSize) : null,
        status: backup.status,
        uploadedAt: backup.uploadedAt,
        uploadCompletedAt: backup.uploadCompletedAt,
        expiresAt: backup.expiresAt,
        backupHash: backup.backupHash,
        retentionUntil: backup.retentionUntil,
        deviceId: backup.deviceId,
        appVersion: backup.appVersion,
        compressionRatio: backup.compressionRatio,
        createdAt: backup.createdAt,
        updatedAt: backup.updatedAt,
        school: backup.school?.name
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      },
      stats: {
        totalBackups: total,
        totalSize: Number(totalSize._sum.fileSize || 0),
        latestBackup: backups[0]?.uploadedAt || null
      }
    })
  } catch (error) {
    console.error('Get backups error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}