import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

interface Params {
  id: string
}

export async function GET(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const backup = await prisma.cloudBackup.findUnique({
      where: { id: params.id },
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
      }
    })

    if (!backup) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    // Convert BigInt to string for JSON serialization
    const serializedBackup = {
      ...backup,
      fileSize: backup.fileSize.toString()
    }

    return NextResponse.json(serializedBackup)
  } catch (error) {
    console.error('Admin backup fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Params }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if backup exists
    const backup = await prisma.cloudBackup.findUnique({
      where: { id: params.id }
    })

    if (!backup) {
      return NextResponse.json({ error: 'Backup not found' }, { status: 404 })
    }

    // TODO: Delete actual file from storage service (R2, S3, etc.)
    // This would depend on your cloud storage implementation
    
    // Delete backup record from database
    await prisma.cloudBackup.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ message: 'Backup deleted successfully' })
  } catch (error) {
    console.error('Admin backup deletion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}