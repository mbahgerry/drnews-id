import {getNewsSitemapPosts} from '@/lib/db-queries'
import {SITE_NAME, SITE_URL} from '@/lib/constants'

// Google News Sitemap -- hanya berisi artikel yang tayang dalam 48 jam terakhir
// sesuai spesifikasi Google Search Central (maksimal 1.000 URL).
export const dynamic = 'force-dynamic'

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) =>
    ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'})[c] as string,
  )
}

export async function GET() {
  const posts = await getNewsSitemapPosts()

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${posts
  .map(
    (p) => `  <url>
    <loc>${escapeXml(`${SITE_URL}/artikel/${p.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>id</news:language>
      </news:publication>
      <news:publication_date>${p.publishedAt}</news:publication_date>
      <news:title>${escapeXml(p.title)}</news:title>
    </news:news>
  </url>`,
  )
  .join('\n')}
</urlset>`

  return new Response(xml, {
    headers: {'Content-Type': 'application/xml; charset=utf-8'},
  })
}
