import {NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {getCurrentUser, hashPassword, verifyPassword} from '@/lib/auth'

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
})

export async function POST(req: NextRequest) {
  const currentUser = await getCurrentUser()
  if (!currentUser) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const parsed = passwordSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      {message: 'Password lama wajib diisi dan password baru minimal 8 karakter.'},
      {status: 400},
    )
  }

  const dbUser = await prisma.user.findUnique({
    where: {id: currentUser.id},
    select: {id: true, passwordHash: true},
  })
  if (!dbUser) return NextResponse.json({message: 'Akun tidak ditemukan'}, {status: 404})

  const valid = await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash)
  if (!valid) {
    return NextResponse.json({message: 'Password lama tidak sesuai.'}, {status: 400})
  }

  const passwordHash = await hashPassword(parsed.data.newPassword)
  await prisma.user.update({
    where: {id: currentUser.id},
    data: {passwordHash},
  })

  return NextResponse.json({ok: true, message: 'Password berhasil diperbarui.'})
}
