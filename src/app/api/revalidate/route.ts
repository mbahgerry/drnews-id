import {revalidatePath} from 'next/cache'
import {NextRequest, NextResponse} from 'next/server'
import {parseBody} from 'next-sanity/webhook'

// Endpoint ini dipanggil OTOMATIS oleh Sanity lewat Webhook setiap kali ada dokumen
// yang di-publish/diubah/dihapus di Studio -- supaya halaman yang sudah di-generate
// (SSG/ISR) langsung diperbarui SAAT ITU JUGA, tanpa perlu menunggu jatah revalidate
// 60 detik yang sudah kita set di tiap page.tsx.
//
// SETUP di sanity.io/manage -> project drnews-cms -> API -> Webhooks:
//   URL   : https://dataradio.id/api/revalidate
//   Dataset: production
//   Trigger: Create, Update, Delete
//   Secret: isi sama persis dengan SANITY_REVALIDATE_SECRET di .env
export async function POST(req: NextRequest) {
  try {
    const {isValidSignature, body} = await parseBody<{
      _type: string
      slug?: {current: string}
    }>(req, process.env.SANITY_REVALIDATE_SECRET)

    if (!isValidSignature) {
      return NextResponse.json({message: 'Signature tidak valid'}, {status: 401})
    }

    if (!body?._type) {
      return NextResponse.json({message: 'Payload tidak lengkap'}, {status: 400})
    }

    // Revalidate homepage selalu -- karena hampir semua perubahan (artikel baru,
    // artikel jadi headline, kategori baru) berpotensi mengubah tampilan homepage.
    revalidatePath('/')

    if (body._type === 'post' && body.slug?.current) {
      revalidatePath(`/artikel/${body.slug.current}`)
      revalidatePath('/artikel')
    }
    if (body._type === 'category') {
      revalidatePath('/', 'layout') // revalidate layout supaya Navbar kategori ikut update
    }

    return NextResponse.json({revalidated: true, now: Date.now()})
  } catch (err) {
    console.error(err)
    return NextResponse.json({message: 'Error saat revalidate'}, {status: 500})
  }
}
