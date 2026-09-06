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

// Helper untuk pilih client yang benar berdasarkan status draft mode.
export function getClient(preview = false) {
  return preview ? previewClient : client
}

const builder = createImageUrlBuilder({projectId, dataset})

export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}
