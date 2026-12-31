import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus} from '@prisma/client'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'

const BOT_UA_PATTERN =
  /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegrambot|slackbot|twitterbot|linkedinbot|discordbot|headless|lighthouse|curl|wget|python-requests/i

const bodySchema = z.object({
  articleId: z.string().min(1).max(100),
})

export async function POST(req: NextRequest) {
  const ua = req.headers.get('user-agent') || ''
  if (!ua || BOT_UA_PATTERN.test(ua)) {
    return NextResponse.json({counted: false, reason: 'bot'}, {status: 200})
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({message: 'Invalid JSON'}, {status: 400})
  }

  const parsed = bodySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({message: 'Invalid articleId'}, {status: 400})
  }

  const now = new Date()
  const updated = await prisma.article.updateMany({
    where: {
      id: parsed.data.articleId,
      OR: [
        {status: ArticleStatus.PUBLISHED},
        {status: ArticleStatus.SCHEDULED, publishedAt: {lte: now}},
      ],
    },
    data: {viewCount: {increment: 1}},
  })

  return NextResponse.json({counted: updated.count > 0})
}
