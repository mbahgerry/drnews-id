import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus} from '@prisma/client'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {guardRequest} from '@/lib/api-guard'

const reactionSchema = z.object({
  type: z.enum(['like', 'helpful', 'insightful', 'surprised']),
})

export async function POST(
  req: NextRequest,
  context: {params: Promise<{slug: string}>},
) {
  const blocked = guardRequest(req, {
    scope: 'article-reaction',
    max: 30,
    windowMs: 5 * 60_000,
    tooManyMessage: 'Terlalu cepat mengirim reaksi. Coba sebentar lagi.',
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

  const parsed = reactionSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({message: 'Jenis reaksi tidak valid'}, {status: 400})
  }

  const updated = await prisma.articleReaction.upsert({
    where: {
      articleId_type: {
        articleId: article.id,
        type: parsed.data.type,
      },
    },
    create: {
      articleId: article.id,
      type: parsed.data.type,
      count: 1,
    },
    update: {
      count: {increment: 1},
    },
    select: {type: true, count: true},
  })

  return NextResponse.json({reaction: updated})
}
