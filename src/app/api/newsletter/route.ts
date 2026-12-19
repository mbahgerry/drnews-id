import {NextRequest, NextResponse} from 'next/server'
import {prisma} from '@/lib/prisma'
import {guardRequest} from '@/lib/api-guard'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function POST(req: NextRequest) {
  const blocked = guardRequest(req, {
    scope: 'newsletter',
    max: 5,
    windowMs: 10 * 60_000,
    tooManyMessage: 'Terlalu banyak percobaan pendaftaran. Coba lagi beberapa menit lagi.',
  })
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  let email: unknown
  try {
    email = (await req.json())?.email
  } catch {
    return NextResponse.json({message: 'Format permintaan tidak valid'}, {status: 400})
  }

  if (typeof email !== 'string' || email.length > 254 || !EMAIL_PATTERN.test(email.trim())) {
    return NextResponse.json({message: 'Alamat email tidak valid'}, {status: 400})
  }

  const normalized = email.trim().toLowerCase()

  try {
    await prisma.subscriber.upsert({
      where: {email: normalized},
      update: {},
      create: {
        email: normalized,
        source: req.headers.get('referer') || 'homepage',
      },
    })
    return NextResponse.json({ok: true})
  } catch (err) {
    console.error('Gagal menyimpan pelanggan newsletter:', err)
    return NextResponse.json({message: 'Gagal menyimpan pendaftaran, coba lagi'}, {status: 500})
  }
}
