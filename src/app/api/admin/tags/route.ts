import {NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {canManageTaxonomy, getCurrentUser} from '@/lib/auth'
import {toSlug} from '@/lib/content'

const tagSchema = z.object({
  title: z.string().min(2).max(60),
})

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const tags = await prisma.tag.findMany({
    orderBy: {title: 'asc'},
    include: {_count: {select: {articles: true}}},
  })
  return NextResponse.json({tags})
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const parsed = tagSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({message: 'Nama tag tidak valid'}, {status: 400})

  const slug = toSlug(parsed.data.title)
  if (!slug) return NextResponse.json({message: 'Slug tag tidak valid'}, {status: 400})

  const tag = await prisma.tag.upsert({
    where: {slug},
    update: {},
    create: {title: parsed.data.title.trim(), slug},
  })
  return NextResponse.json({tag}, {status: 201})
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!canManageTaxonomy(user)) return NextResponse.json({message: 'Forbidden'}, {status: 403})

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({message: 'ID wajib diisi'}, {status: 400})

  await prisma.tag.delete({where: {id}}).catch(() => null)
  return NextResponse.json({ok: true})
}
