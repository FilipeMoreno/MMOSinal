import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createMessageSchema = z.object({
  content: z.string().min(1)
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

    const body = await request.json()
    const { content } = createMessageSchema.parse(body)

    // Verify user owns the ticket
    const ticket = await prisma.ticket.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    })

    if (!ticket) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }

    // Don't allow messages on closed tickets
    if (ticket.status === 'CLOSED') {
      return NextResponse.json({ error: 'Cannot add messages to closed tickets' }, { status: 400 })
    }

    const message = await prisma.ticketMessage.create({
      data: {
        content,
        ticketId: params.id,
        isStaff: false
      }
    })

    // Update ticket status to OPEN if it was RESOLVED
    if (ticket.status === 'RESOLVED') {
      await prisma.ticket.update({
        where: { id: params.id },
        data: { status: 'OPEN' }
      })
    }

    return NextResponse.json(message, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create message error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}