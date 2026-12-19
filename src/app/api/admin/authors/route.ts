import {NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {revalidatePath} from 'next/cache'
import {prisma} from '@/lib/prisma'
import {canManageTaxonomy, getCurrentUser} from '@/lib/auth'
import {toSlug} from '@/lib/content'

const createAuthorSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().max(100).optional(),
  bio: z.string().max(500).nullable().optional(),
  imageUrl: z.string().max(500).nullable().optional(),
})

const updateAuthorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(100).optional(),
  bio: z.string().max(500).nullable().optional(),
  imageUrl: z.string().max(500).nullable().optional(),
})

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const authors = await prisma.author.findMany({
    orderBy: {name: 'asc'},
    include: {_count: {select: {articles: true}}},
  })
  return NextResponse.json({authors})
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const parsed = createAuthorSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({message: 'Data penulis tidak valid'}, {status: 400})
  }

  const slug = toSlug(parsed.data.slug?.trim() || parsed.data.name)
  if (!slug) return NextResponse.json({message: 'Slug tidak valid'}, {status: 400})

  const existing = await prisma.author.findUnique({where: {slug}})
  if (existing) return NextResponse.json({message: 'Penulis dengan slug ini sudah ada'}, {status: 409})

  const author = await prisma.author.create({
    data: {
      name: parsed.data.name.trim(),
      slug,
      bio: parsed.data.bio?.trim() || null,
      imageUrl: parsed.data.imageUrl?.trim() || null,
    },
  })

  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return NextResponse.json({author}, {status: 201})
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const parsed = updateAuthorSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({message: 'Data penulis tidak valid'}, {status: 400})
  }

  const {id, name, bio, imageUrl} = parsed.data
  const author = await prisma.author.update({
    where: {id},
    data: {
      ...(name !== undefined ? {name: name.trim()} : {}),
      ...(bio !== undefined ? {bio: bio?.trim() || null} : {}),
      ...(imageUrl !== undefined ? {imageUrl: imageUrl?.trim() || null} : {}),
    },
  })

  revalidatePath('/')
  revalidatePath(`/penulis/${author.slug}`)
  return NextResponse.json({author})
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({message: 'ID wajib diisi'}, {status: 400})

  await prisma.author.delete({where: {id}}).catch(() => null)
  revalidatePath('/')
  revalidatePath('/sitemap.xml')
  return NextResponse.json({ok: true})
}
