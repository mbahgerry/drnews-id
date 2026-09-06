import {draftMode} from 'next/headers'
import {redirect} from 'next/navigation'
import {NextRequest} from 'next/server'
import {previewClient} from '@/lib/sanity'

// Endpoint ini yang dipanggil saat editor klik tombol "Preview" di Sanity Studio.
// Alurnya:
//   1. Studio arahkan browser ke /api/draft?secret=...&slug=judul-artikel
//   2. Endpoint ini cek secret cocok -> aktifkan Draft Mode (via cookie khusus Next.js)
//   3. Redirect ke halaman artikel sungguhan -- yang otomatis akan pakai previewClient
//      (lihat draftMode() check di app/(site)/artikel/[slug]/page.tsx)
export async function GET(request: NextRequest) {
  const {searchParams} = new URL(request.url)
  const secret = searchParams.get('secret')
  const slug = searchParams.get('slug')

  const expectedSecret = process.env.NEXT_PUBLIC_SANITY_PREVIEW_SECRET

  // Kalau secret belum diset sama sekali di .env, JANGAN biarkan endpoint terbuka --
  // tanpa pengecekan ini, `secret === undefined` bisa lolos lewat URL tanpa parameter.
  if (!expectedSecret) {
    return new Response('Preview belum dikonfigurasi (NEXT_PUBLIC_SANITY_PREVIEW_SECRET kosong)', {
      status: 500,
    })
  }

  // Server bisa baca variable NEXT_PUBLIC_ juga -- sengaja dipakai variable yang sama
  // dengan yang dibaca Studio (client-side) di sanity.config.ts, supaya nilainya selalu sinkron.
  if (secret !== expectedSecret) {
    return new Response('Token preview tidak valid', {status: 401})
  }

  if (!slug) {
    return new Response('Slug artikel tidak diberikan', {status: 400})
  }

  // Verifikasi dulu artikel dengan slug ini SUNGGUH ADA (draft atau published),
  // supaya endpoint ini tidak bisa dipakai untuk redirect ke URL sembarangan (open redirect).
  //
  // WAJIB pakai previewClient (yang bawa token & perspective previewDrafts), BUKAN client
  // biasa. Client biasa cuma melihat dokumen yang sudah dipublish -- padahal justru artikel
  // yang BELUM PERNAH dipublish adalah kasus utama fitur preview ini.
  const exists = await previewClient.fetch<string | null>(
    `*[_type == "post" && slug.current == $slug][0]._id`,
    {slug},
  )
  if (!exists) {
    return new Response('Artikel tidak ditemukan', {status: 404})
  }

  const draft = await draftMode()
  draft.enable()

  redirect(`/artikel/${slug}`)
}
