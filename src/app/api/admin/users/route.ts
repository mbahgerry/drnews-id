import {NextRequest, NextResponse} from 'next/server'
import {UserRole} from '@prisma/client'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {getCurrentUser, hashPassword, isAdmin} from '@/lib/auth'
import {toSlug} from '@/lib/content'

const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(150),
  password: z.string().min(8).max(128),
  role: z.enum(['ADMIN', 'EDITOR', 'REPORTER']).default('REPORTER'),
  authorId: z.string().nullable().optional(),
  createAuthorProfile: z.boolean().optional().default(true),
})

const updateUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2).max(100).optional(),
  role: z.enum(['ADMIN', 'EDITOR', 'REPORTER']).optional(),
  authorId: z.string().nullable().optional(),
  newPassword: z.string().min(8).max(128).optional(),
})

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!isAdmin(user)) {
    return NextResponse.json({message: 'Hanya Admin yang dapat mengelola akun'}, {status: 403})
  }

  const users = await prisma.user.findMany({
    orderBy: [{role: 'asc'}, {name: 'asc'}],
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      authorId: true,
      createdAt: true,
      author: {select: {id: true, name: true, slug: true}},
      _count: {select: {articles: true}},
    },
  })

  return NextResponse.json({users})
}

export async function POST(req: NextRequest) {
  const currentUser = await getCurrentUser()
  if (!currentUser) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!isAdmin(currentUser)) {
    return NextResponse.json({message: 'Hanya Admin yang dapat membuat akun'}, {status: 403})
  }

  const parsed = createUserSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      {message: 'Data akun tidak valid (password minimal 8 karakter dan email harus benar).'},
      {status: 400},
    )
  }

  const email = parsed.data.email.trim().toLowerCase()
  const name = parsed.data.name.trim()

  const existing = await prisma.user.findUnique({where: {email}, select: {id: true}})
  if (existing) {
    return NextResponse.json({message: 'Email sudah terdaftar pada akun lain.'}, {status: 409})
  }

  let resolvedAuthorId: string | null = parsed.data.authorId || null

  // Jika belum memilih profil penulis yang ada dan opsi buat otomatis aktif,
  // buatkan atau tautkan profil Author berdasarkan slug nama wartawan.
  if (!resolvedAuthorId && parsed.data.createAuthorProfile) {
    const baseSlug = toSlug(name)
    if (baseSlug) {
      const author = await prisma.author.upsert({
        where: {slug: baseSlug},
        update: {},
        create: {
          name,
          slug: baseSlug,
          bio: parsed.data.role === 'REPORTER' ? `Wartawan ${name} — Redaksi Dataradio.id.` : null,
        },
      })
      resolvedAuthorId = author.id
    }
  }

  const passwordHash = await hashPassword(parsed.data.password)
  const created = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: parsed.data.role as UserRole,
      authorId: resolvedAuthorId,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      authorId: true,
      createdAt: true,
      author: {select: {id: true, name: true, slug: true}},
    },
  })

  return NextResponse.json({user: created}, {status: 201})
}

export async function PATCH(req: NextRequest) {
  const currentUser = await getCurrentUser()
  if (!currentUser) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!isAdmin(currentUser)) {
    return NextResponse.json({message: 'Hanya Admin yang dapat mengubah akun'}, {status: 403})
  }

  const parsed = updateUserSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      {message: 'Data pembaruan akun tidak valid (password minimal 8 karakter).'},
      {status: 400},
    )
  }

  const {id, name, role, authorId, newPassword} = parsed.data
  const target = await prisma.user.findUnique({where: {id}, select: {id: true, role: true}})
  if (!target) {
    return NextResponse.json({message: 'Akun tidak ditemukan.'}, {status: 404})
  }

  // Cegah menurunkan Admin terakhir agar panel tidak terkunci tanpa Admin
  if (target.role === 'ADMIN' && role && role !== 'ADMIN') {
    const adminCount = await prisma.user.count({where: {role: 'ADMIN'}})
    if (adminCount <= 1) {
      return NextResponse.json(
        {message: 'Tidak bisa mengubah peran Admin terakhir di sistem.'},
        {status: 400},
      )
    }
  }

  const passwordHash = newPassword ? await hashPassword(newPassword) : undefined

  const updated = await prisma.user.update({
    where: {id},
    data: {
      ...(name !== undefined ? {name: name.trim()} : {}),
      ...(role !== undefined ? {role: role as UserRole} : {}),
      ...(authorId !== undefined ? {authorId: authorId || null} : {}),
      ...(passwordHash ? {passwordHash} : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      authorId: true,
      createdAt: true,
      author: {select: {id: true, name: true, slug: true}},
    },
  })

  // Jika password direset oleh Admin, paksa logout sesi lama akun tersebut (kecuali diri sendiri)
  if (passwordHash && id !== currentUser.id) {
    await prisma.session.deleteMany({where: {userId: id}})
  }

  return NextResponse.json({user: updated})
}

export async function DELETE(req: NextRequest) {
  const currentUser = await getCurrentUser()
  if (!currentUser) return NextResponse.json({message: 'Unauthorized'}, {status: 401})
  if (!isAdmin(currentUser)) {
    return NextResponse.json({message: 'Hanya Admin yang dapat menghapus akun'}, {status: 403})
  }

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({message: 'ID wajib diisi'}, {status: 400})
  if (id === currentUser.id) {
    return NextResponse.json({message: 'Tidak dapat menghapus akun yang sedang dipakai login.'}, {status: 400})
  }

  const target = await prisma.user.findUnique({where: {id}, select: {id: true, role: true}})
  if (!target) return NextResponse.json({message: 'Akun tidak ditemukan'}, {status: 404})

  if (target.role === 'ADMIN') {
    const adminCount = await prisma.user.count({where: {role: 'ADMIN'}})
    if (adminCount <= 1) {
      return NextResponse.json({message: 'Tidak bisa menghapus Admin terakhir.'}, {status: 400})
    }
  }

  await prisma.user.delete({where: {id}})
  return NextResponse.json({ok: true})
}
