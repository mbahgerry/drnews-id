import {NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {revalidatePath} from 'next/cache'
import {prisma} from '@/lib/prisma'
import {canManageTaxonomy, getCurrentUser} from '@/lib/auth'
import {toSlug} from '@/lib/content'

const categorySchema = z.object({
  title: z.string().min(2).max(80),
  slug: z.string().max(80).optional(),
  description: z.string().max(300).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
})

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const categories = await prisma.category.findMany({
    orderBy: [{sortOrder: 'asc'}, {title: 'asc'}],
    include: {_count: {select: {articles: true}}},
  })
  return NextResponse.json({categories})
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const parsed = categorySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({message: 'Data kategori tidak valid'}, {status: 400})
  }

  const slug = toSlug(parsed.data.slug?.trim() || parsed.data.title)
  if (!slug) return NextResponse.json({message: 'Slug tidak valid'}, {status: 400})

  const existing = await prisma.category.findUnique({where: {slug}})
  if (existing) return NextResponse.json({message: 'Kategori sudah ada'}, {status: 409})

  const category = await prisma.category.create({
    data: {
      title: parsed.data.title.trim(),
      slug,
      description: parsed.data.description?.trim() || null,
      sortOrder: parsed.data.sortOrder,
    },
  })

  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return NextResponse.json({category}, {status: 201})
}

const updateCategorySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(2).max(80).optional(),
  description: z.string().max(300).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
})

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const parsed = updateCategorySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({message: 'Data kategori tidak valid'}, {status: 400})
  }

  const {id, title, description, sortOrder} = parsed.data
  const category = await prisma.category.update({
    where: {id},
    data: {
      ...(title !== undefined ? {title: title.trim()} : {}),
      ...(description !== undefined ? {description: description?.trim() || null} : {}),
      ...(sortOrder !== undefined ? {sortOrder} : {}),
    },
  })

  revalidatePath('/')
  revalidatePath(`/kategori/${category.slug}`)
  return NextResponse.json({category})
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({message: 'ID wajib diisi'}, {status: 400})

  await prisma.category.delete({where: {id}}).catch(() => null)
  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return NextResponse.json({ok: true})
}
