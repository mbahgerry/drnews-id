import {client} from '@/lib/sanity'
import {ALL_POST_SLUGS_QUERY, CATEGORIES_QUERY} from '@/lib/queries'
import {SITE_URL} from '@/lib/constants'

// Sitemap dinamis -- di-generate ulang setiap kali Google (atau siapapun) mengakses
// /sitemap.xml, langsung dari data Sanity terkini. Ini penting untuk SEO: search engine
// pakai file ini untuk tahu semua URL yang perlu di-index, termasuk artikel yang baru
// dipublish hari ini sekalipun.
export async function GET() {
  const [posts, categories] = await Promise.all([
    client.fetch<{slug: string; updatedAt: string}[]>(ALL_POST_SLUGS_QUERY),
    client.fetch<{slug: string}[]>(CATEGORIES_QUERY),
  ])

  const staticUrls = [
    {loc: SITE_URL, priority: '1.0'},
    {loc: `${SITE_URL}/artikel`, priority: '0.8'},
  ]

  const categoryUrls = categories.map((c) => ({
    loc: `${SITE_URL}/kategori/${c.slug}`,
    priority: '0.7',
  }))

  const articleUrls = posts.map((p) => ({
    loc: `${SITE_URL}/artikel/${p.slug}`,
    lastmod: p.updatedAt,
    priority: '0.6',
  }))

  const allUrls = [...staticUrls, ...categoryUrls, ...articleUrls]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    ${'lastmod' in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>`

  return new Response(xml, {
    headers: {'Content-Type': 'application/xml'},
  })
}
