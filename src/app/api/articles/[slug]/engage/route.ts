import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus, CommentStatus} from '@prisma/client'
import {prisma} from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  context: {params: Promise<{slug: string}>},
) {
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

  const [reactions, comments] = await Promise.all([
    prisma.articleReaction.findMany({
      where: {articleId: article.id},
      select: {type: true, count: true},
    }),
    prisma.comment.findMany({
      where: {articleId: article.id, status: CommentStatus.APPROVED},
      orderBy: {createdAt: 'desc'},
      take: 100,
      select: {
        id: true,
        authorName: true,
        content: true,
        createdAt: true,
      },
    }),
  ])

  const reactionMap: Record<string, number> = {
    like: 0,
    helpful: 0,
    insightful: 0,
    surprised: 0,
  }
  for (const r of reactions) {
    reactionMap[r.type] = r.count
  }

  return NextResponse.json({
    reactions: reactionMap,
    comments: comments.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      content: c.content,
      createdAt: c.createdAt.toISOString(),
    })),
  })
}
