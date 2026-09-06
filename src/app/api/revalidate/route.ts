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
    const secret = process.env.SANITY_REVALIDATE_SECRET
    if (!secret) {
      return NextResponse.json(
        {message: 'SANITY_REVALIDATE_SECRET belum diisi di environment server'},
        {status: 500},
      )
    }

    const {isValidSignature, body} = await parseBody<{
      _type: string
      slug?: {current: string}
    }>(req, secret)

    if (!isValidSignature) {
      return NextResponse.json({message: 'Signature tidak valid'}, {status: 401})
    }

    if (!body?._type) {
      return NextResponse.json({message: 'Payload tidak lengkap'}, {status: 400})
    }

    const revalidated: string[] = []
    const touch = (path: string, type?: 'page' | 'layout') => {
      revalidatePath(path, type)
      revalidated.push(path)
    }

    // Revalidate homepage selalu -- karena hampir semua perubahan (artikel baru,
    // artikel jadi headline, kategori baru) berpotensi mengubah tampilan homepage.
    touch('/')

    if (body._type === 'post') {
      touch('/artikel')
      if (body.slug?.current) {
        touch(`/artikel/${body.slug.current}`)
      }
      // Satu artikel muncul di banyak halaman listing sekaligus (kategori, tag, penulis).
      // Karena payload webhook tidak memberi tahu kategori/tag/penulis mana yang terdampak,
      // kita revalidate SELURUH halaman dari route dinamis tersebut. Ini yang hilang di
      // versi sebelumnya: halaman /kategori/... tetap menampilkan data lama sampai ISR
      // 60 detik jalan sendiri.
      touch('/kategori/[slug]', 'page')
      touch('/tag/[slug]', 'page')
      touch('/penulis/[slug]', 'page')
    }

    if (body._type === 'category' || body._type === 'breakingNews') {
      // Navbar kategori & ticker breaking news dirender di Header, yang berada di layout --
      // jadi yang perlu di-revalidate adalah layout-nya, bukan cuma satu halaman.
      touch('/', 'layout')
    }

    if (body._type === 'category') touch('/kategori/[slug]', 'page')
    if (body._type === 'tag') touch('/tag/[slug]', 'page')
    if (body._type === 'author') touch('/penulis/[slug]', 'page')

    return NextResponse.json({revalidated: true, paths: revalidated, now: Date.now()})
  } catch (err) {
    console.error(err)
    return NextResponse.json({message: 'Error saat revalidate'}, {status: 500})
  }
}
