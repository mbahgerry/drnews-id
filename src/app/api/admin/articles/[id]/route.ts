import {NextRequest, NextResponse} from 'next/server'
import {ArticleStatus} from '@prisma/client'
import {z} from 'zod'
import {revalidatePath} from 'next/cache'
import {prisma} from '@/lib/prisma'
import {getCurrentUser} from '@/lib/auth'
import {sanitizeArticleHtml, toSlug} from '@/lib/content'

const updateSchema = z.object({
  title: z.string().min(3).max(220).optional(),
  slug: z.string().max(150).optional(),
  excerpt: z.string().max(600).optional(),
  contentHtml: z.string().optional(),
  mainImageUrl: z.string().max(500).nullable().optional(),
  mainImageAlt: z.string().max(220).nullable().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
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

  const nextStatus = (data.status ?? existing.status) as ArticleStatus
  let publishedAt = existing.publishedAt
  if (data.publishedAt !== undefined) {
    publishedAt = data.publishedAt ? new Date(data.publishedAt) : null
  } else if (nextStatus === ArticleStatus.PUBLISHED && !existing.publishedAt) {
    publishedAt = new Date()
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
      ...(data.isHeadline !== undefined ? {isHeadline: data.isHeadline} : {}),
      ...(data.isTrending !== undefined ? {isTrending: data.isTrending} : {}),
      ...(data.aiInsight !== undefined ? {aiInsight: data.aiInsight?.trim() || null} : {}),
      ...(data.videoEmbed !== undefined ? {videoEmbed: data.videoEmbed?.trim() || null} : {}),
      ...(data.twitterEmbed !== undefined ? {twitterEmbed: data.twitterEmbed?.trim() || null} : {}),
      ...(data.metaTitle !== undefined ? {metaTitle: data.metaTitle?.trim() || null} : {}),
      ...(data.metaDescription !== undefined ? {metaDescription: data.metaDescription?.trim() || null} : {}),
      ...(data.noIndex !== undefined ? {noIndex: data.noIndex} : {}),
      publishedAt,
      ...(data.categoryId !== undefined ? {categoryId: data.categoryId || null} : {}),
      ...(data.authorId !== undefined ? {authorId: data.authorId || null} : {}),
      ...(data.tagIds !== undefined ? {tags: {set: data.tagIds.map((tagId) => ({id: tagId}))}} : {}),
    },
  })

  revalidatePath('/')
  revalidatePath('/artikel')
  revalidatePath(`/artikel/${existing.slug}`)
  revalidatePath(`/artikel/${article.slug}`)
  revalidatePath('/sitemap.xml')

  return NextResponse.json({article})
}

export async function DELETE(
  _req: NextRequest,
  context: {params: Promise<{id: string}>},
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const {id} = await context.params
  const existing = await prisma.article.findUnique({where: {id}, select: {slug: true}})
  if (!existing) return NextResponse.json({message: 'Artikel tidak ditemukan'}, {status: 404})

  await prisma.article.delete({where: {id}})

  revalidatePath('/')
  revalidatePath('/artikel')
  revalidatePath(`/artikel/${existing.slug}`)
  revalidatePath('/sitemap.xml')

  return NextResponse.json({ok: true})
}
