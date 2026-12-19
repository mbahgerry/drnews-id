import {getSitemapData} from '@/lib/db-queries'
import {SITE_URL} from '@/lib/constants'

export const dynamic = 'force-dynamic'

type UrlEntry = {loc: string; lastmod?: string; priority: string}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) =>
    ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'})[c] as string,
  )
}

export async function GET() {
  const {posts, categories, tags, authors} = await getSitemapData()

  const allUrls: UrlEntry[] = [
    {loc: SITE_URL, priority: '1.0'},
    {loc: `${SITE_URL}/artikel`, priority: '0.8'},
    {loc: `${SITE_URL}/tentang`, priority: '0.6'},
    {loc: `${SITE_URL}/pedoman-media-siber`, priority: '0.6'},
    {loc: `${SITE_URL}/kontak`, priority: '0.6'},
    {loc: `${SITE_URL}/kebijakan-privasi`, priority: '0.4'},
    ...categories.map((c) => ({loc: `${SITE_URL}/kategori/${c.slug}`, priority: '0.7'})),
    ...posts.map((p) => ({
      loc: `${SITE_URL}/artikel/${p.slug}`,
      lastmod: p.updatedAt,
      priority: '0.6',
    })),
    ...tags.map((t) => ({loc: `${SITE_URL}/tag/${t.slug}`, priority: '0.4'})),
    ...authors.map((a) => ({loc: `${SITE_URL}/penulis/${a.slug}`, priority: '0.4'})),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`

  return new Response(xml, {
    headers: {'Content-Type': 'application/xml; charset=utf-8'},
  })
}
