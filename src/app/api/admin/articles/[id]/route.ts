import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus} from '@prisma/client'
import {z} from 'zod'
import {revalidatePath} from 'next/cache'
import {prisma} from '@/lib/prisma'
import {canAccessArticle, canPublish, getCurrentUser} from '@/lib/auth'
import {sanitizeArticleHtml, toSlug} from '@/lib/content'

const updateSchema = z.object({
  title: z.string().min(3).max(220).optional(),
  slug: z.string().max(150).optional(),
  excerpt: z.string().max(600).optional(),
  contentHtml: z.string().optional(),
  mainImageUrl: z.string().max(500).nullable().optional(),
  mainImageAlt: z.string().max(220).nullable().optional(),
  status: z.enum(['DRAFT', 'IN_REVIEW', 'SCHEDULED', 'PUBLISHED']).optional(),
  revisionNote: z.string().max(1500).nullable().optional(),
  isHeadline: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  aiInsight: z.string().max(1000).nullable().optional(),
  videoEmbed: z.string().max(500).nullable().optional(),
  twitterEmbed: z.string().max(500).nullable().optional(),
  metaTitle: z.string().max(220).nullable().optional(),
  metaDescription: z.string().max(320).nullable().optional(),
  noIndex: z.boolean().optional(),
  publishedAt: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  authorId: z.string().nullable().optional(),
  tagIds: z.array(z.string()).optional(),
})

export async function GET(
  _req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const {id} = await context.params
  const article = await prisma.article.findUnique({
    where: {id},
    include: {
      category: {select: {id: true, title: true}},
      author: {select: {id: true, name: true}},
      tags: {select: {id: true, title: true}},
    },
  })
  if (!article) return NextResponse.json({message: 'Artikel tidak ditemukan'}, {status: 404})
  if (!canAccessArticle(user, article)) {
    return NextResponse.json({message: 'Anda tidak memiliki akses ke artikel ini'}, {status: 403})
  }
  return NextResponse.json({article})
}

export async function PATCH(
  req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const {id} = await context.params
  const existing = await prisma.article.findUnique({where: {id}})
  if (!existing) return NextResponse.json({message: 'Artikel tidak ditemukan'}, {status: 404})
  if (!canAccessArticle(user, existing)) {
    return NextResponse.json({message: 'Anda hanya dapat mengedit berita milik Anda sendiri'}, {status: 403})
  }

  const isPublisher = canPublish(user)
  if (
    !isPublisher &&
    (existing.status === ArticleStatus.PUBLISHED || existing.status === ArticleStatus.SCHEDULED)
  ) {
    return NextResponse.json(
      {message: 'Berita yang sudah tayang atau terjadwal hanya dapat diubah oleh Redaktur atau Admin.'},
      {status: 403},
    )
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({message: 'Format JSON tidak valid'}, {status: 400})
  }

  const parsed = updateSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      {message: 'Data pembaruan tidak valid', errors: parsed.error.flatten()},
      {status: 400},
    )
  }

  const data = parsed.data
  const nextSlug = data.slug !== undefined ? toSlug(data.slug || data.title || existing.title) : existing.slug
  if (!nextSlug) return NextResponse.json({message: 'Slug tidak valid'}, {status: 400})

  if (nextSlug !== existing.slug) {
    const conflict = await prisma.article.findUnique({where: {slug: nextSlug}, select: {id: true}})
    if (conflict) return NextResponse.json({message: 'Slug sudah dipakai artikel lain'}, {status: 409})
  }

  const nextStatus: ArticleStatus = isPublisher
    ? ((data.status ?? existing.status) as ArticleStatus)
    : data.status === 'IN_REVIEW'
      ? ArticleStatus.IN_REVIEW
      : data.status === 'DRAFT'
        ? ArticleStatus.DRAFT
        : existing.status
  let publishedAt = existing.publishedAt
  if (isPublisher) {
    if (data.publishedAt !== undefined) {
      publishedAt = data.publishedAt ? new Date(data.publishedAt) : null
    } else if (nextStatus === ArticleStatus.PUBLISHED && !existing.publishedAt) {
      publishedAt = new Date()
    }
  }

  if (nextStatus === ArticleStatus.SCHEDULED) {
    if (!publishedAt || Number.isNaN(publishedAt.getTime())) {
      return NextResponse.json(
        {message: 'Tanggal & jam tayang wajib diisi untuk artikel terjadwal.'},
        {status: 400},
      )
    }
  }

  const article = await prisma.article.update({
    where: {id},
    data: {
      ...(data.title !== undefined ? {title: data.title.trim()} : {}),
      slug: nextSlug,
      ...(data.excerpt !== undefined ? {excerpt: data.excerpt.trim()} : {}),
      ...(data.contentHtml !== undefined ? {contentHtml: sanitizeArticleHtml(data.contentHtml)} : {}),
      ...(data.mainImageUrl !== undefined ? {mainImageUrl: data.mainImageUrl?.trim() || null} : {}),
      ...(data.mainImageAlt !== undefined ? {mainImageAlt: data.mainImageAlt?.trim() || null} : {}),
      status: nextStatus,
      ...(isPublisher && data.revisionNote !== undefined
        ? {revisionNote: data.revisionNote?.trim() || null}
        : {}),
      ...(isPublisher && data.isHeadline !== undefined ? {isHeadline: data.isHeadline} : {}),
      ...(isPublisher && data.isTrending !== undefined ? {isTrending: data.isTrending} : {}),
      ...(data.aiInsight !== undefined ? {aiInsight: data.aiInsight?.trim() || null} : {}),
      ...(data.videoEmbed !== undefined ? {videoEmbed: data.videoEmbed?.trim() || null} : {}),
      ...(data.twitterEmbed !== undefined ? {twitterEmbed: data.twitterEmbed?.trim() || null} : {}),
      ...(data.metaTitle !== undefined ? {metaTitle: data.metaTitle?.trim() || null} : {}),
      ...(data.metaDescription !== undefined ? {metaDescription: data.metaDescription?.trim() || null} : {}),
      ...(data.noIndex !== undefined ? {noIndex: data.noIndex} : {}),
      publishedAt,
      ...(data.categoryId !== undefined ? {categoryId: data.categoryId || null} : {}),
      ...(isPublisher && data.authorId !== undefined ? {authorId: data.authorId || null} : {}),
      ...(data.tagIds !== undefined ? {tags: {set: data.tagIds.map((tagId) => ({id: tagId}))}} : {}),
    },
  })

  revalidatePath('/')
  revalidatePath('/artikel')
  revalidatePath(`/artikel/${existing.slug}`)
  revalidatePath(`/artikel/${article.slug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/news-sitemap.xml')
  revalidatePath('/rss.xml')

  return NextResponse.json({article})
}

export async function DELETE(
  _req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const {id} = await context.params
  const existing = await prisma.article.findUnique({
    where: {id},
    select: {slug: true, status: true, createdById: true, authorId: true},
  })
  if (!existing) return NextResponse.json({message: 'Artikel tidak ditemukan'}, {status: 404})
  if (!canAccessArticle(user, existing)) {
    return NextResponse.json({message: 'Anda tidak memiliki akses untuk menghapus berita ini'}, {status: 403})
  }
  if (
    !canPublish(user) &&
    (existing.status === ArticleStatus.PUBLISHED || existing.status === ArticleStatus.SCHEDULED)
  ) {
    return NextResponse.json(
      {message: 'Berita yang sudah tayang atau terjadwal hanya dapat dihapus oleh Redaktur atau Admin.'},
      {status: 403},
    )
  }

  await prisma.article.delete({where: {id}})

  revalidatePath('/')
  revalidatePath('/artikel')
  revalidatePath(`/artikel/${existing.slug}`)
  revalidatePath('/sitemap.xml')
  revalidatePath('/news-sitemap.xml')
  revalidatePath('/rss.xml')

  return NextResponse.json({ok: true})
}
