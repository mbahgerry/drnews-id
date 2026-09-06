import {client} from '@/lib/sanity'
import {
  ALL_POST_SLUGS_QUERY,
  ALL_TAG_SLUGS_QUERY,
  ALL_AUTHOR_SLUGS_QUERY,
  CATEGORIES_QUERY,
} from '@/lib/queries'
import {SITE_URL} from '@/lib/constants'

// Sitemap dinamis -- di-generate ulang dari data Sanity terkini. Ini penting untuk SEO:
// search engine pakai file ini untuk tahu semua URL yang perlu di-index, termasuk artikel
// yang baru dipublish hari ini sekalipun.
//
// LOKASI FILE PENTING: route ini HARUS berada di src/app/sitemap.xml/ (bukan di dalam
// src/app/api/), karena robots.txt mengarahkan crawler ke ${SITE_URL}/sitemap.xml DAN
// robots.txt melarang crawling seluruh path /api. Versi sebelumnya menaruhnya di
// /api/sitemap.xml sehingga alamat yang diumumkan ke Google (/sitemap.xml) kosong,
// sekaligus alamat aslinya diblokir oleh aturan Disallow: /api.

export const revalidate = 3600

type UrlEntry = {loc: string; lastmod?: string; priority: string}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) =>
    ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'})[c] as string,
  )
}

export async function GET() {
  const [posts, categories, tags, authors] = await Promise.all([
    client.fetch<{slug: string; updatedAt: string}[]>(ALL_POST_SLUGS_QUERY),
    client.fetch<{slug: string}[]>(CATEGORIES_QUERY),
    client.fetch<{slug: string}[]>(ALL_TAG_SLUGS_QUERY),
    client.fetch<{slug: string}[]>(ALL_AUTHOR_SLUGS_QUERY),
  ])

  const allUrls: UrlEntry[] = [
    {loc: SITE_URL, priority: '1.0'},
    {loc: `${SITE_URL}/artikel`, priority: '0.8'},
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
