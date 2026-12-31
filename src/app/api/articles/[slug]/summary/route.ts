import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus} from '@prisma/client'
import {prisma} from '@/lib/prisma'
import {callAI, extractJsonObject} from '@/lib/ai'
import {stripHtml} from '@/lib/content'
import {guardRequest} from '@/lib/api-guard'

type SummaryCacheEntry = {
  key: string
  points: string[]
  source: 'ai' | 'extractive'
  expiresAt: number
}

const summaryCache = new Map<string, SummaryCacheEntry>()

function extractiveThreePoints(title: string, excerpt: string, plainText: string): string[] {
  const cleaned = plainText
    .replace(/^(?:dataradio\.id|dr\s*news)\s*[|–—:-]\s*/i, '')
    .trim()

  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35 && s.length <= 240)

  const points: string[] = []
  if (excerpt && excerpt.trim().length >= 25) {
    const cleanExcerpt = excerpt
      .replace(/^(?:dataradio\.id|dr\s*news)\s*[|–—:-]\s*/i, '')
      .trim()
    points.push(cleanExcerpt)
  }

  for (const s of sentences) {
    if (points.length >= 3) break
    const norm = s.toLowerCase().slice(0, 32)
    if (!points.some((p) => p.toLowerCase().includes(norm))) {
      points.push(s)
    }
  }

  if (points.length === 0) {
    points.push(title)
  }

  return points.slice(0, 3)
}

export async function POST(
  req: NextRequest,
  context: {params: Promise<{slug: string}>},
) {
  const blocked = guardRequest(req, {
    scope: 'article-summary',
    max: 15,
    windowMs: 5 * 60_000,
    tooManyMessage: 'Terlalu banyak permintaan ringkasan. Coba sebentar lagi.',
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
    select: {
      id: true,
      title: true,
      excerpt: true,
      contentHtml: true,
      aiInsight: true,
      updatedAt: true,
    },
  })

  if (!article) {
    return NextResponse.json({message: 'Artikel tidak ditemukan'}, {status: 404})
  }

  const cacheKey = `${article.id}:${article.updatedAt.getTime()}`
  const cached = summaryCache.get(article.id)
  if (cached && cached.key === cacheKey && cached.expiresAt > Date.now()) {
    return NextResponse.json({points: cached.points, source: cached.source})
  }

  const plainText = stripHtml(article.contentHtml || '')
  const hasAiKey = Boolean(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY)

  if (hasAiKey && plainText.length >= 120) {
    try {
      const system = `Kamu adalah editor berita Dataradio.id.
Buat ringkasan 3 poin singkat ("Intinya") dalam Bahasa Indonesia yang akurat, netral, dan mudah dipindai pembaca HP.
Jangan mengarang fakta di luar artikel.
Balas HANYA JSON valid:
{"points": ["poin 1 (maks 22 kata)", "poin 2 (maks 22 kata)", "poin 3 (maks 22 kata)"]}`

      const userMessage = `Judul: ${article.title}
Ringkasan: ${article.excerpt || '(kosong)'}
Isi artikel:
${plainText.slice(0, 3500)}`

      const {text} = await callAI(system, userMessage, 350)
      const parsed = extractJsonObject<{points: string[]}>(text)
      const points = Array.isArray(parsed.points)
        ? parsed.points.map((p) => String(p).trim()).filter(Boolean).slice(0, 3)
        : []

      if (points.length > 0) {
        summaryCache.set(article.id, {
          key: cacheKey,
          points,
          source: 'ai',
          expiresAt: Date.now() + 60 * 60 * 1000, // 1 jam
        })
        return NextResponse.json({points, source: 'ai'})
      }
    } catch {
      // Jatuh ke ringkasan ekstraktif bila API AI gagal/limit
    }
  }

  const fallbackPoints = extractiveThreePoints(article.title, article.excerpt, plainText)
  summaryCache.set(article.id, {
    key: cacheKey,
    points: fallbackPoints,
    source: 'extractive',
    expiresAt: Date.now() + 15 * 60 * 1000,
  })

  return NextResponse.json({points: fallbackPoints, source: 'extractive'})
}
