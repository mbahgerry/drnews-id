import {SITE_NAME, SITE_URL} from '@/lib/constants'
import {imageUrl} from '@/lib/sanity'

type Props = {
  title: string
  excerpt: string
  mainImage: any
  publishedAt: string
  updatedAt?: string
  authorName?: string
  authorSlug?: string
  slug: string
}

// Menyuntikkan JSON-LD schema.org "NewsArticle" -- ini yang membuat artikel berpeluang
// muncul sebagai rich snippet / masuk Google News, beda dari sekadar meta tag OG biasa.
export default function JsonLd({
  title,
  excerpt,
  mainImage,
  publishedAt,
  updatedAt,
  authorName,
  authorSlug,
  slug,
}: Props) {
  const url = `${SITE_URL}/artikel/${slug}`
  const ogImage = imageUrl(mainImage, 1200, 630)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: title,
    description: excerpt,
    image: ogImage ? [ogImage] : undefined,
    datePublished: publishedAt,
    // Google menganjurkan dateModified ikut disertakan -- dipakai untuk menandai
    // artikel yang sudah diperbarui (penting untuk berita yang terus berkembang).
    dateModified: updatedAt || publishedAt,
    author: authorName
      ? [
          {
            '@type': 'Person',
            name: authorName,
            ...(authorSlug ? {url: `${SITE_URL}/penulis/${authorSlug}`} : {}),
          },
        ]
      : undefined,
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/images/logo-drnews.png`,
      },
    },
    // Sesuai spesifikasi schema.org, mainEntityOfPage berupa objek WebPage ber-@id,
    // bukan string URL polos.
    mainEntityOfPage: {'@type': 'WebPage', '@id': url},
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}}
    />
  )
}
