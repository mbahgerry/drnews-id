import type {Metadata} from 'next'
import {urlFor} from './sanity'
import {SITE_NAME, SITE_URL, SITE_DESCRIPTION} from './constants'

type SeoInput = {
  title: string
  excerpt?: string
  mainImage?: any
  slug: string
  path?: string // 'artikel' | 'kategori' | 'tag' | 'penulis'
  seo?: {metaTitle?: string; metaDescription?: string; noIndex?: boolean}
}

// Fungsi tunggal untuk generate <Metadata> Next.js secara konsisten di semua halaman detail.
// Prioritas: field seo.metaTitle/metaDescription kalau diisi editor, fallback ke title/excerpt.
export function buildMetadata({title, excerpt, mainImage, slug, path = 'artikel', seo}: SeoInput): Metadata {
  const metaTitle = seo?.metaTitle || title
  const metaDescription = seo?.metaDescription || excerpt || SITE_DESCRIPTION
  const url = `${SITE_URL}/${path}/${slug}`
  const imageUrl = mainImage ? urlFor(mainImage).width(1200).height(630).url() : undefined

  return {
    title: `${metaTitle} — ${SITE_NAME}`,
    description: metaDescription,
    alternates: {canonical: url},
    robots: seo?.noIndex ? {index: false, follow: false} : {index: true, follow: true},
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url,
      siteName: SITE_NAME,
      type: 'article',
      images: imageUrl ? [{url: imageUrl, width: 1200, height: 630}] : undefined,
      locale: 'id_ID',
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDescription,
      images: imageUrl ? [imageUrl] : undefined,
    },
  }
}
