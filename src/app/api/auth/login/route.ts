import {NextRequest, NextResponse} from 'next/server'
import {z} from 'zod'
import {prisma} from '@/lib/prisma'
import {createSession, verifyPassword} from '@/lib/auth'
import {guardRequest} from '@/lib/api-guard'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  const blocked = guardRequest(req, {
    scope: 'admin-login',
    max: 10,
    windowMs: 10 * 60_000,
    tooManyMessage: 'Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.',
  })
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({message: 'Format permintaan tidak valid'}, {status: 400})
  }

  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({message: 'Email dan password wajib diisi dengan benar'}, {status: 400})
  }

  const email = parsed.data.email.trim().toLowerCase()
  const user = await prisma.user.findUnique({where: {email}})
  if (!user) {
    return NextResponse.json({message: 'Email atau password salah'}, {status: 401})
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash)
  if (!valid) {
    return NextResponse.json({message: 'Email atau password salah'}, {status: 401})
  }

  await createSession(user.id)
  return NextResponse.json({
    user: {id: user.id, email: user.email, name: user.name, role: user.role},
  })
}
