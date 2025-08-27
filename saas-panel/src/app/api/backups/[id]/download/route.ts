import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const r2Client = new S3Client({
  region: 'auto',
  endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY!,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_KEY!,
  },
  forcePathStyle: true,
})

export async function POST(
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

    if (backup.status !== 'UPLOADED') {
      return NextResponse.json({ 
        error: 'Backup not available for download' 
      }, { status: 400 })
    }

    // Generate presigned download URL
    const getCommand = new GetObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET!,
      Key: backup.fileUrl,
      ResponseContentDisposition: `attachment; filename="${backup.name}.mmosinal"`
    })

    const downloadUrl = await getSignedUrl(r2Client, getCommand, {
      expiresIn: 3600 // 1 hour
    })

    return NextResponse.json({
      downloadUrl,
      expiresIn: 3600,
      fileName: backup.name,
      fileSize: Number(backup.fileSize)
    })

  } catch (error) {
    console.error('Download URL generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate download URL' },
      { status: 500 }
    )
  }
}