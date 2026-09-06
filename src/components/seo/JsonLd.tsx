import {SITE_NAME, SITE_URL} from '@/lib/constants'
import {urlFor} from '@/lib/sanity'

type Props = {
  title: string
  excerpt: string
  mainImage: any
  publishedAt: string
  authorName?: string
  slug: string
}

// Menyuntikkan JSON-LD schema.org "NewsArticle" -- ini yang membuat artikel berpeluang
// muncul sebagai rich snippet / masuk Google News, beda dari sekadar meta tag OG biasa.
export default function JsonLd({title, excerpt, mainImage, publishedAt, authorName, slug}: Props) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: title,
    description: excerpt,
    image: mainImage ? [urlFor(mainImage).width(1200).height(630).url()] : undefined,
    datePublished: publishedAt,
    author: authorName ? [{'@type': 'Person', name: authorName}] : undefined,
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/images/logo-drnews.png`,
      },
    },
    mainEntityOfPage: `${SITE_URL}/artikel/${slug}`,
  }

  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd)}}
    />
  )
}
