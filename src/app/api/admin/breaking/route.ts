import {NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {revalidatePath} from 'next/cache'
import {prisma} from '@/lib/prisma'
import {canManageTaxonomy, getCurrentUser} from '@/lib/auth'

const breakingSchema = z.object({
  text: z.string().min(4).max(200),
  articleId: z.string().nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
})

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const items = await prisma.breakingNewsItem.findMany({
    orderBy: [{sortOrder: 'asc'}, {createdAt: 'desc'}],
    include: {article: {select: {id: true, title: true, slug: true}}},
  })
  return NextResponse.json({items})
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const parsed = breakingSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({message: 'Teks breaking news tidak valid'}, {status: 400})

  const item = await prisma.breakingNewsItem.create({
    data: {
      text: parsed.data.text.trim(),
      articleId: parsed.data.articleId || null,
      sortOrder: parsed.data.sortOrder,
      isActive: true,
    },
  })
  revalidatePath('/')
  return NextResponse.json({item}, {status: 201})
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({message: 'ID wajib diisi'}, {status: 400})

  await prisma.breakingNewsItem.delete({where: {id}}).catch(() => null)
  revalidatePath('/')
  return NextResponse.json({ok: true})
}
