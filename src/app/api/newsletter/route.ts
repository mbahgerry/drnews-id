import {createHash} from 'node:crypto'
import {NextRequest, NextResponse} from 'next/server'
import {getWriteClient} from '@/lib/sanity'
import {guardRequest} from '@/lib/api-guard'

// Menyimpan email pendaftar newsletter sebagai dokumen `subscriber` di Sanity.
//
// KENAPA ENDPOINT INI DIBUAT: sebelumnya komponen Newsletter cuma menampilkan pesan
// "email Mbah sudah tercatat" tanpa mengirim data ke mana pun. Itu keliru secara etika
// (memberi tahu pengunjung sesuatu yang tidak benar) sekaligus merugikan -- semua email
// yang pernah didaftarkan pengunjung selama ini hilang begitu saja.
//
// Endpoint ini BELUM mengirim email apa pun. Yang dilakukannya adalah mengumpulkan
// daftar pelanggan di Studio ("Pelanggan Newsletter"), supaya nanti tinggal diekspor
// ke penyedia email (Mailchimp/Resend/dsb) saat fitur kirim-massal siap dipakai.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function POST(req: NextRequest) {
  const blocked = guardRequest(req, {
    scope: 'newsletter',
    max: 5,
    windowMs: 10 * 60_000,
    tooManyMessage: 'Terlalu banyak percobaan pendaftaran. Coba lagi beberapa menit lagi.',
  })
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  const writeClient = getWriteClient()
  if (!writeClient) {
    // Jujur ke pengunjung: fiturnya memang belum aktif, bukan pura-pura berhasil.
    return NextResponse.json(
      {message: 'Pendaftaran newsletter belum aktif. Silakan coba lagi nanti.'},
      {status: 503},
    )
  }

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

  // _id dibuat deterministik dari hash email, dengan dua manfaat sekaligus:
  //   1. Pendaftaran ulang dengan email yang sama tidak membuat dokumen ganda
  //      (createIfNotExists langsung mengabaikannya).
  //   2. Alamat email tidak ikut tercetak di dalam _id dokumen.
  const id = `subscriber.${createHash('sha256').update(normalized).digest('hex').slice(0, 32)}`

  try {
    await writeClient.createIfNotExists({
      _id: id,
      _type: 'subscriber',
      email: normalized,
      subscribedAt: new Date().toISOString(),
      source: req.headers.get('referer') || 'homepage',
    })
    return NextResponse.json({ok: true})
  } catch (err) {
    console.error('Gagal menyimpan pelanggan newsletter:', err)
    return NextResponse.json({message: 'Gagal menyimpan pendaftaran, coba lagi'}, {status: 500})
  }
}
