import {NextRequest, NextResponse} from 'next/server'
import {CommentStatus} from '@prisma/client'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {canPublish, getCurrentUser} from '@/lib/auth'

const updateSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']),
})

export async function PATCH(
  req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canPublish(user)) {
    return NextResponse.json({message: 'Forbidden'}, {status: 403})
  }

  const {id} = await context.params
  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({message: 'Invalid JSON'}, {status: 400})
  }

  const parsed = updateSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({message: 'Status komentar tidak valid'}, {status: 400})
  }

  const existing = await prisma.comment.findUnique({where: {id}, select: {id: true}})
  if (!existing) {
    return NextResponse.json({message: 'Komentar tidak ditemukan'}, {status: 404})
  }

  const comment = await prisma.comment.update({
    where: {id},
    data: {status: parsed.data.status as CommentStatus},
    select: {id: true, status: true},
  })

  return NextResponse.json({comment})
}

export async function DELETE(
  _req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canPublish(user)) {
    return NextResponse.json({message: 'Forbidden'}, {status: 403})
  }

  const {id} = await context.params
  await prisma.comment.delete({where: {id}}).catch(() => null)
  return NextResponse.json({ok: true})
}
