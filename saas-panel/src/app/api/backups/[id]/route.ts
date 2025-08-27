import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { S3Client, DeleteObjectCommand } from '@aws-sdk/client-s3'

const r2Client = new S3Client({
  region: 'auto',
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY!,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_KEY!,
  },
  forcePathStyle: true,
})

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const backupId = params.id

    // Find backup and verify ownership
    const backup = await prisma.cloudBackup.findUnique({
      where: { id: backupId }
    })

    if (!backup) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    if (backup.userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Delete from R2 storage
    try {
      const deleteCommand = new DeleteObjectCommand({
        Bucket: process.env.CLOUDFLARE_R2_BUCKET!,
        Key: backup.fileUrl
      })
      
      await r2Client.send(deleteCommand)
      console.log(`Deleted backup file from R2: ${backup.fileUrl}`)
    } catch (r2Error) {
      console.warn('Failed to delete file from R2 (file may not exist):', r2Error)
      // Continue with database deletion even if R2 deletion fails
    }

    // Mark backup as deleted in database (soft delete)
    await prisma.cloudBackup.update({
      where: { id: backupId },
      data: {
        status: 'DELETED',
        updatedAt: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Backup deleted successfully'
    })

  } catch (error) {
    console.error('Delete backup error:', error)
    return NextResponse.json(
      { error: 'Failed to delete backup' },
      { status: 500 }
    )
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const backupId = params.id

    // Find backup and verify ownership
    const backup = await prisma.cloudBackup.findUnique({
      where: { id: backupId },
      include: {
        school: {
          select: {
            name: true
          }
        }
      }
    })

    if (!backup) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    if (backup.userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    return NextResponse.json({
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
    })

  } catch (error) {
    console.error('Get backup error:', error)
    return NextResponse.json(
      { error: 'Failed to get backup' },
      { status: 500 }
    )
  }
}