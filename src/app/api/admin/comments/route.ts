import {NextRequest, NextResponse} from 'next/server'
import {CommentStatus} from '@prisma/client'
import {prisma} from '@/lib/prisma'
import {canPublish, getCurrentUser} from '@/lib/auth'

export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canPublish(user)) {
    return NextResponse.json({message: 'Hanya Redaktur atau Admin yang dapat memoderasi komentar.'}, {status: 403})
  }

  const rawStatus = req.nextUrl.searchParams.get('status') || 'ALL'
  const valid = ['PENDING', 'APPROVED', 'REJECTED']
  const where = valid.includes(rawStatus) ? {status: rawStatus as CommentStatus} : {}

  const [comments, pendingCount, approvedCount, rejectedCount] = await Promise.all([
    prisma.comment.findMany({
      where,
      orderBy: {createdAt: 'desc'},
      take: 200,
      include: {
        article: {select: {id: true, title: true, slug: true}},
      },
    }),
    prisma.comment.count({where: {status: CommentStatus.PENDING}}),
    prisma.comment.count({where: {status: CommentStatus.APPROVED}}),
    prisma.comment.count({where: {status: CommentStatus.REJECTED}}),
  ])

  return NextResponse.json({
    comments: comments.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      authorEmail: c.authorEmail,
      content: c.content,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
      article: c.article,
    })),
    counts: {pending: pendingCount, approved: approvedCount, rejected: rejectedCount},
  })
}
