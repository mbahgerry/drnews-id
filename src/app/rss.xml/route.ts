import {getRssPosts} from '@/lib/db-queries'
import {SITE_DESCRIPTION, SITE_NAME, SITE_URL} from '@/lib/constants'

export const dynamic = 'force-dynamic'

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) =>
    ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'})[c] as string,
  )
}

function toAbsoluteUrl(url: string | null): string | null {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${SITE_URL}${url.startsWith('/') ? url : `/${url}`}`
}

export async function GET() {
  const posts = await getRssPosts(30)
  const lastBuildDate = posts[0]?.publishedAt ?? new Date().toUTCString()

  const itemsXml = posts
    .map((post) => {
      const link = `${SITE_URL}/artikel/${post.slug}`
      const enclosureUrl = toAbsoluteUrl(post.mainImageUrl)
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(post.publishedAt)}</pubDate>
      <description>${escapeXml(post.excerpt || post.title)}</description>${
        post.category ? `\n      <category>${escapeXml(post.category)}</category>` : ''
      }${
        post.author ? `\n      <author>${escapeXml(post.author)}</author>` : ''
      }${
        enclosureUrl
          ? `\n      <enclosure url="${escapeXml(enclosureUrl)}" type="image/jpeg" />`
          : ''
      }
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>id</language>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <atom:link href="${escapeXml(`${SITE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300',
    },
  })
}
