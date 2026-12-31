import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus} from '@prisma/client'
import {z} from 'zod'
import {revalidatePath} from 'next/cache'
import {prisma} from '@/lib/prisma'
import {canPublish, getCurrentUser} from '@/lib/auth'
import {sanitizeArticleHtml, toSlug} from '@/lib/content'

const articleSchema = z.object({
  title: z.string().min(3).max(220),
  slug: z.string().max(150).optional(),
  excerpt: z.string().max(600).optional().default(''),
  contentHtml: z.string().optional().default(''),
  mainImageUrl: z.string().max(500).nullable().optional(),
  mainImageAlt: z.string().max(220).nullable().optional(),
  status: z.enum(['DRAFT', 'IN_REVIEW', 'SCHEDULED', 'PUBLISHED']).default('DRAFT'),
  isHeadline: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  aiInsight: z.string().max(1000).nullable().optional(),
  videoEmbed: z.string().max(500).nullable().optional(),
  twitterEmbed: z.string().max(500).nullable().optional(),
  metaTitle: z.string().max(220).nullable().optional(),
  metaDescription: z.string().max(320).nullable().optional(),
  noIndex: z.boolean().default(false),
  publishedAt: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  authorId: z.string().nullable().optional(),
  tagIds: z.array(z.string()).optional().default([]),
})

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const where = canPublish(user)
    ? {}
    : {
        OR: [
          {createdById: user.id},
          ...(user.authorId ? [{authorId: user.authorId}] : []),
        ],
      }

  const articles = await prisma.article.findMany({
    where,
    orderBy: {updatedAt: 'desc'},
    include: {
      category: {select: {id: true, title: true, slug: true}},
      author: {select: {id: true, name: true}},
      tags: {select: {id: true, title: true}},
    },
  })

  return NextResponse.json({articles})
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({message: 'Format JSON tidak valid'}, {status: 400})
  }

  const parsed = articleSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      {message: 'Data artikel belum valid', errors: parsed.error.flatten()},
      {status: 400},
    )
  }

  const data = parsed.data
  const slug = toSlug(data.slug?.trim() || data.title)
  if (!slug) {
    return NextResponse.json({message: 'Slug tidak valid'}, {status: 400})
  }

  const exists = await prisma.article.findUnique({where: {slug}, select: {id: true}})
  if (exists) {
    return NextResponse.json({message: 'Slug sudah dipakai artikel lain'}, {status: 409})
  }

  const isPublisher = canPublish(user)
  const finalStatus: ArticleStatus = isPublisher
    ? (data.status as ArticleStatus)
    : data.status === 'IN_REVIEW'
      ? ArticleStatus.IN_REVIEW
      : ArticleStatus.DRAFT
  const finalIsHeadline = isPublisher ? data.isHeadline : false
  const finalIsTrending = isPublisher ? data.isTrending : false
  const finalAuthorId = isPublisher ? data.authorId || null : user.authorId || data.authorId || null

  if (finalStatus === ArticleStatus.SCHEDULED) {
    if (!data.publishedAt || Number.isNaN(new Date(data.publishedAt).getTime())) {
      return NextResponse.json(
        {message: 'Tanggal & jam tayang wajib diisi untuk artikel terjadwal.'},
        {status: 400},
      )
    }
  }

  const publishedAt =
    finalStatus === ArticleStatus.PUBLISHED
      ? data.publishedAt
        ? new Date(data.publishedAt)
        : new Date()
      : isPublisher && data.publishedAt
        ? new Date(data.publishedAt)
        : null

  const article = await prisma.article.create({
    data: {
      title: data.title.trim(),
      slug,
      excerpt: data.excerpt.trim(),
      contentHtml: sanitizeArticleHtml(data.contentHtml),
      mainImageUrl: data.mainImageUrl?.trim() || null,
      mainImageAlt: data.mainImageAlt?.trim() || null,
      status: finalStatus,
      isHeadline: finalIsHeadline,
      isTrending: finalIsTrending,
      aiInsight: data.aiInsight?.trim() || null,
      videoEmbed: data.videoEmbed?.trim() || null,
      twitterEmbed: data.twitterEmbed?.trim() || null,
      metaTitle: data.metaTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
      noIndex: data.noIndex,
      publishedAt,
      categoryId: data.categoryId || null,
      authorId: finalAuthorId,
      createdById: user.id,
      tags: data.tagIds.length > 0 ? {connect: data.tagIds.map((id) => ({id}))} : undefined,
    },
  })

  revalidatePath('/')
  revalidatePath('/artikel')
  revalidatePath(`/artikel/${article.slug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/news-sitemap.xml')
  revalidatePath('/rss.xml')

  return NextResponse.json({article}, {status: 201})
}
