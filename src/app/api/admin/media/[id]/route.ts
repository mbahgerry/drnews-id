import {unlink} from 'node:fs/promises'
import path from 'node:path'
import {NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {canPublish, getCurrentUser} from '@/lib/auth'
import {UPLOAD_DIR} from '@/lib/uploads'

const updateSchema = z.object({
  alt: z.string().max(220).optional(),
  caption: z.string().max(500).optional(),
})

export async function PATCH(
  req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const {id} = await context.params
  const existing = await prisma.mediaItem.findUnique({where: {id}})
  if (!existing) {
    return NextResponse.json({message: 'File media tidak ditemukan'}, {status: 404})
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({message: 'Format JSON tidak valid'}, {status: 400})
  }

  const parsed = updateSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({message: 'Data keterangan gambar tidak valid'}, {status: 400})
  }

  const updated = await prisma.mediaItem.update({
    where: {id},
    data: {
      ...(parsed.data.alt !== undefined ? {alt: parsed.data.alt.trim()} : {}),
      ...(parsed.data.caption !== undefined ? {caption: parsed.data.caption.trim()} : {}),
    },
    select: {
      id: true,
      filename: true,
      url: true,
      originalName: true,
      alt: true,
      caption: true,
      mimeType: true,
      sizeBytes: true,
      createdAt: true,
    },
  })

  return NextResponse.json({item: updated})
}

export async function DELETE(
  _req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const {id} = await context.params
  const existing = await prisma.mediaItem.findUnique({where: {id}})
  if (!existing) {
    return NextResponse.json({message: 'File media tidak ditemukan'}, {status: 404})
  }

  const isPublisher = canPublish(user)
  if (!isPublisher && existing.uploadedById !== user.id) {
    return NextResponse.json(
      {message: 'Anda hanya dapat menghapus gambar yang Anda unggah sendiri.'},
      {status: 403},
    )
  }

  const usageCount = await prisma.article.count({
    where: {mainImageUrl: existing.url},
  })
  if (usageCount > 0 && !isPublisher) {
    return NextResponse.json(
      {message: `Gambar ini sedang dipakai di ${usageCount} artikel dan hanya bisa dihapus oleh Redaktur atau Admin.`},
      {status: 403},
    )
  }

  await prisma.mediaItem.delete({where: {id}})

  const safeName = path.basename(existing.filename)
  if (safeName === existing.filename) {
    await unlink(path.join(UPLOAD_DIR, safeName)).catch(() => {})
  }

  return NextResponse.json({ok: true})
}
