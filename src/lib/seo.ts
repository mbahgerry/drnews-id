import type {Metadata} from 'next'
import {imageUrl} from './sanity'
import {SITE_NAME, SITE_URL, SITE_DESCRIPTION} from './constants'

type SeoInput = {
  title: string
  excerpt?: string
  mainImage?: any
  slug: string
  path?: string // 'artikel' | 'kategori' | 'tag' | 'penulis'
  seo?: {metaTitle?: string; metaDescription?: string; noIndex?: boolean}
}

function toAbsoluteOgImage(rawUrl: string | null): string | undefined {
  if (!rawUrl) return undefined
  if (rawUrl.startsWith('/uploads/')) {
    const sep = rawUrl.includes('?') ? '&' : '?'
    return `${SITE_URL}${rawUrl}${sep}og=1`
  }
  if (rawUrl.startsWith('/')) {
    return `${SITE_URL}${rawUrl}`
  }
  return rawUrl
}

function cleanMetaDescription(input: string): string {
  return input
    .replace(/^(?:dataradio\.id|dr\s*news)\s*[|–—:-]\s*/i, '')
    .trim()
}

// Fungsi tunggal untuk generate <Metadata> Next.js secara konsisten di semua halaman detail.
// Prioritas: field seo.metaTitle/metaDescription kalau diisi editor, fallback ke title/excerpt.
//
// CATATAN: `title` di sini sengaja dikembalikan APA ADANYA (tanpa "— Dataradio.id").
// Suffix nama situs sudah ditambahkan otomatis oleh title.template di src/app/layout.tsx.
// Kalau ditempel lagi di sini, judul tab jadi dobel: "Judul — Dataradio.id — Dataradio.id".
export function buildMetadata({title, excerpt, mainImage, slug, path = 'artikel', seo}: SeoInput): Metadata {
  const metaTitle = seo?.metaTitle || title
  const metaDescription = cleanMetaDescription(seo?.metaDescription || excerpt || SITE_DESCRIPTION)
  const url = `${SITE_URL}/${path}/${slug}`
  const ogImage = toAbsoluteOgImage(imageUrl(mainImage, 1200, 630))

  return {
    title: metaTitle,
    description: metaDescription,
    alternates: {canonical: url},
    robots: seo?.noIndex ? {index: false, follow: false} : {index: true, follow: true},
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url,
      siteName: SITE_NAME,
      type: 'article',
      images: ogImage
        ? [{url: ogImage, secureUrl: ogImage, width: 1200, height: 630, type: 'image/jpeg', alt: metaTitle}]
        : undefined,
      locale: 'id_ID',
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDescription,
      images: ogImage ? [ogImage] : undefined,
    },
  }
}
