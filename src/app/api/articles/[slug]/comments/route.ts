import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus, CommentStatus} from '@prisma/client'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {guardRequest} from '@/lib/api-guard'

const commentSchema = z.object({
  authorName: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
  authorEmail: z.string().trim().email('Email tidak valid').max(160).optional().or(z.literal('')),
  content: z.string().trim().min(5, 'Komentar minimal 5 karakter').max(1500),
})

export async function POST(
  req: NextRequest,
  context: {params: Promise<{slug: string}>},
) {
  const blocked = guardRequest(req, {
    scope: 'article-comment',
    max: 6,
    windowMs: 10 * 60_000,
    tooManyMessage: 'Terlalu banyak komentar dikirim. Coba lagi beberapa menit lagi.',
  })
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  const {slug} = await context.params
  const now = new Date()
  const article = await prisma.article.findFirst({
    where: {
      slug,
      OR: [
        {status: ArticleStatus.PUBLISHED},
        {status: ArticleStatus.SCHEDULED, publishedAt: {lte: now}},
      ],
    },
    select: {id: true},
  })
  if (!article) {
    return NextResponse.json({message: 'Artikel tidak ditemukan'}, {status: 404})
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({message: 'Format JSON tidak valid'}, {status: 400})
  }

  const parsed = commentSchema.safeParse(raw)
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message || 'Isi komentar belum valid'
    return NextResponse.json({message: firstMsg}, {status: 400})
  }

  const comment = await prisma.comment.create({
    data: {
      articleId: article.id,
      authorName: parsed.data.authorName,
      authorEmail: parsed.data.authorEmail || null,
      content: parsed.data.content,
      status: CommentStatus.PENDING,
    },
    select: {id: true, status: true},
  })

  return NextResponse.json(
    {
      comment,
      message: 'Terima kasih! Komentar Anda telah dikirim dan menunggu moderasi redaksi.',
    },
    {status: 201},
  )
}
