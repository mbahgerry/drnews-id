import {createClient} from 'next-sanity'
import createImageUrlBuilder from '@sanity/image-url'
import type {SanityImageSource} from '@sanity/image-url/lib/types/types'

export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET!
export const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2024-01-01'

// Client untuk data PUBLISHED saja (dipakai di hampir semua halaman publik).
// useCdn: true -> lebih cepat, cocok untuk konten yang tidak butuh update per-detik.
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
})

// Client khusus untuk Preview/Draft Mode -- BUTUH token, dan mengambil draft juga.
// useCdn HARUS false di sini supaya selalu dapat data terbaru (bukan cache CDN).
export const previewClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  token: process.env.SANITY_API_READ_TOKEN,
  perspective: 'previewDrafts',
})

// Client untuk MENULIS ke dataset (dipakai /api/newsletter untuk menyimpan email
// pelanggan). SERVER-ONLY -- SANITY_API_WRITE_TOKEN tidak berawalan NEXT_PUBLIC_,
// jadi tidak pernah ikut ke bundle browser. Sengaja dibuat lewat fungsi (bukan
// konstanta seperti dua client di atas) supaya aplikasi tetap bisa dibangun & jalan
// walau tokennya belum diisi -- fitur yang membutuhkannya tinggal memeriksa null.
export function getWriteClient() {
  const token = process.env.SANITY_API_WRITE_TOKEN
  if (!token) return null
  return createClient({projectId, dataset, apiVersion, useCdn: false, token})
}

// Helper untuk pilih client yang benar berdasarkan status draft mode.
export function getClient(preview = false) {
  return preview ? previewClient : client
}

const builder = createImageUrlBuilder({projectId, dataset})

export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}

// Versi AMAN dari urlFor: kalau `source` kosong/null (misal artikel lama yang belum
// punya gambar utama, atau asset yang sudah dihapus dari Sanity), builder.image()
// akan melempar error dan merusak seluruh halaman. Helper ini mengembalikan `null`
// supaya komponen bisa memilih menampilkan placeholder, bukan gagal total.
export function imageUrl(source: SanityImageSource | {url?: string} | string | null | undefined, width: number, height: number): string | null {
  if (!source) return null
  if (typeof source === 'string') return source.trim() || null
  if (typeof source === 'object' && 'url' in source && typeof source.url === 'string') {
    return source.url.trim() || null
  }
  try {
    return builder.image(source as SanityImageSource).width(width).height(height).fit('crop').auto('format').url()
  } catch {
    return null
  }
}
