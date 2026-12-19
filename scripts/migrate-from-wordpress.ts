import {createHash} from 'node:crypto'
import {mkdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {ArticleStatus, PrismaClient} from '@prisma/client'
import {sanitizeArticleHtml, stripHtml, toSlug} from '../src/lib/content'
import {ALLOWED_IMAGE_TYPES, UPLOAD_DIR} from '../src/lib/uploads'

// Script migrasi artikel lama dari WordPress REST API (/wp-json/wp/v2/) ke PostgreSQL (Prisma).
// Secara default berjalan dalam mode DRY-RUN (tidak mengubah database maupun mengunduh file).
// Tambahkan flag --apply untuk benar-benar menyimpan data ke database & folder uploads.
//
// Contoh:
//   npm run db:migrate:wp -- --url=https://dataradio.id --limit=10
//   npm run db:migrate:wp -- --url=https://dataradio.id --apply
//   npm run db:migrate:wp -- --url=https://dataradio.id --apply --skip-images

const prisma = new PrismaClient()

type CliOptions = {
  baseUrl: string
  apply: boolean
  skipImages: boolean
  limit: number | null
  redirectsOut: string | null
}

function parseArgs(): CliOptions {
  const args = process.argv.slice(2)
  let baseUrl = 'https://dataradio.id'
  let apply = false
  let skipImages = false
  let limit: number | null = null
  let redirectsOut: string | null = 'wp-redirects.json'

  for (const arg of args) {
    if (arg === '--apply') apply = true
    else if (arg === '--skip-images') skipImages = true
    else if (arg.startsWith('--url=')) baseUrl = arg.slice('--url='.length).replace(/\/+$/, '')
    else if (arg.startsWith('--limit=')) {
      const parsed = Number.parseInt(arg.slice('--limit='.length), 10)
      if (Number.isFinite(parsed) && parsed > 0) limit = parsed
    } else if (arg.startsWith('--redirects-out=')) {
      const val = arg.slice('--redirects-out='.length).trim()
      redirectsOut = val || null
    }
  }

  return {baseUrl, apply, skipImages, limit, redirectsOut}
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&#8216;|&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8230;|&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ')
    .trim()
}

type WpTerm = {id: number; name: string; slug: string; description?: string}
type WpUser = {id: number; name: string; slug: string; description?: string}
type WpPost = {
  id: number
  date_gmt?: string
  date?: string
  slug: string
  link: string
  status: string
  title?: {rendered?: string}
  excerpt?: {rendered?: string}
  content?: {rendered?: string}
  categories?: number[]
  tags?: number[]
  author?: number
  _embedded?: {
    'wp:featuredmedia'?: Array<{
      source_url?: string
      alt_text?: string
    }>
    author?: Array<{name?: string; slug?: string; description?: string}>
  }
}

async function fetchJson<T>(url: string): Promise<{data: T; totalPages: number}> {
  const res = await fetch(url, {
    headers: {'User-Agent': 'drnews-id-migrator/1.0'},
  })
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengambil ${url}`)
  }
  const totalPages = Number.parseInt(res.headers.get('x-wp-totalpages') || '1', 10) || 1
  const data = (await res.json()) as T
  return {data, totalPages}
}

async function fetchAllPaginated<T>(endpoint: string, maxItems: number | null = null): Promise<T[]> {
  const items: T[] = []
  let page = 1
  const sep = endpoint.includes('?') ? '&' : '?'

  while (true) {
    const perPage = maxItems ? Math.min(50, maxItems - items.length) : 50
    if (perPage <= 0) break

    const url = `${endpoint}${sep}per_page=${perPage}&page=${page}`
    const {data, totalPages} = await fetchJson<T[]>(url)
    if (!Array.isArray(data) || data.length === 0) break

    items.push(...data)
    if (page >= totalPages || (maxItems && items.length >= maxItems)) break
    page += 1
  }

  return maxItems ? items.slice(0, maxItems) : items
}

async function downloadImage(imageUrl: string): Promise<string | null> {
  try {
    const res = await fetch(imageUrl, {
      headers: {'User-Agent': 'drnews-id-migrator/1.0'},
    })
    if (!res.ok) return null

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
    const ext = ALLOWED_IMAGE_TYPES[contentType]
    if (!ext) return null

    const buffer = Buffer.from(await res.arrayBuffer())
    const hash = createHash('sha256').update(imageUrl).digest('hex').slice(0, 16)
    const filename = `wp-${hash}.${ext}`

    await mkdir(UPLOAD_DIR, {recursive: true})
    await writeFile(path.join(UPLOAD_DIR, filename), buffer)
    return `/uploads/${filename}`
  } catch (err) {
    console.warn(`  [gambar gagal] ${imageUrl}:`, err instanceof Error ? err.message : err)
    return null
  }
}

function getPathname(urlString: string): string {
  try {
    return new URL(urlString).pathname
  } catch {
    return urlString
  }
}

async function main() {
  const opts = parseArgs()
  const apiBase = `${opts.baseUrl}/wp-json/wp/v2`

  console.log('=== Migrasi WordPress -> PostgreSQL (Prisma) ===')
  console.log(`Sumber  : ${opts.baseUrl}`)
  console.log(`Mode    : ${opts.apply ? 'APPLY (menulis ke DB)' : 'DRY-RUN (simulasi saja)'}`)
  console.log(`Gambar  : ${opts.skipImages ? 'dilewati (pakai URL asli)' : `diunduh ke ${UPLOAD_DIR}`}`)
  if (opts.limit) console.log(`Batas   : maksimal ${opts.limit} artikel`)
  console.log('')

  console.log('1) Mengambil kategori & tag WordPress...')
  const [wpCategories, wpTags] = await Promise.all([
    fetchAllPaginated<WpTerm>(`${apiBase}/categories`),
    fetchAllPaginated<WpTerm>(`${apiBase}/tags`),
  ])
  console.log(`   Ditemukan ${wpCategories.length} kategori, ${wpTags.length} tag.`)

  let wpUsers: WpUser[] = []
  try {
    wpUsers = await fetchAllPaginated<WpUser>(`${apiBase}/users`)
    console.log(`   Ditemukan ${wpUsers.length} penulis.`)
  } catch {
    console.log('   Info: endpoint /users dibatasi WordPress, fallback ke author dari _embed / Redaksi Dataradio.')
  }

  console.log('2) Mengambil daftar artikel WordPress...')
  const wpPosts = await fetchAllPaginated<WpPost>(`${apiBase}/posts?_embed=1`, opts.limit)
  console.log(`   Ditemukan ${wpPosts.length} artikel.`)

  if (wpPosts.length === 0) {
    console.log('Tidak ada artikel untuk dimigrasikan.')
    return
  }

  const categoryIdMap = new Map<number, string>()
  const tagIdMap = new Map<number, string>()
  const authorIdMap = new Map<number, string>()
  const redirects: Array<{from: string; to: string; status: number}> = []

  let defaultAuthorId: string | null = null

  if (opts.apply) {
    const defaultAuthor = await prisma.author.upsert({
      where: {slug: 'redaksi-dataradio'},
      update: {},
      create: {
        name: 'Redaksi Dataradio',
        slug: 'redaksi-dataradio',
        bio: 'Tim redaksi dataradio.id.',
      },
    })
    defaultAuthorId = defaultAuthor.id

    for (const cat of wpCategories) {
      const slug = toSlug(cat.slug || cat.name)
      if (!slug || slug === 'uncategorized') continue
      const saved = await prisma.category.upsert({
        where: {slug},
        update: {title: decodeHtmlEntities(cat.name)},
        create: {
          title: decodeHtmlEntities(cat.name),
          slug,
          description: cat.description ? stripHtml(cat.description) : null,
        },
      })
      categoryIdMap.set(cat.id, saved.id)
    }

    for (const tag of wpTags) {
      const slug = toSlug(tag.slug || tag.name)
      if (!slug) continue
      const saved = await prisma.tag.upsert({
        where: {slug},
        update: {title: decodeHtmlEntities(tag.name)},
        create: {title: decodeHtmlEntities(tag.name), slug},
      })
      tagIdMap.set(tag.id, saved.id)
    }

    for (const user of wpUsers) {
      const slug = toSlug(user.slug || user.name)
      if (!slug) continue
      const saved = await prisma.author.upsert({
        where: {slug},
        update: {name: decodeHtmlEntities(user.name)},
        create: {
          name: decodeHtmlEntities(user.name),
          slug,
          bio: user.description ? stripHtml(user.description) : null,
        },
      })
      authorIdMap.set(user.id, saved.id)
    }
  }

  let created = 0
  let updated = 0
  let downloadedImages = 0

  for (const post of wpPosts) {
    const title = decodeHtmlEntities(post.title?.rendered || 'Tanpa Judul')
    const slug = toSlug(post.slug || title)
    if (!slug) continue

    const excerpt = decodeHtmlEntities(stripHtml(post.excerpt?.rendered || '')).slice(0, 500)
    const contentHtml = sanitizeArticleHtml(post.content?.rendered || '')
    const publishedDate = post.date_gmt
      ? new Date(`${post.date_gmt.endsWith('Z') ? post.date_gmt : `${post.date_gmt}Z`}`)
      : post.date
        ? new Date(post.date)
        : new Date()

    const featured = post._embedded?.['wp:featuredmedia']?.[0]
    const featuredUrl = featured?.source_url || null
    const featuredAlt = featured?.alt_text ? decodeHtmlEntities(featured.alt_text) : title

    const oldPath = getPathname(post.link)
    const newPath = `/artikel/${slug}`
    if (oldPath && oldPath !== newPath) {
      redirects.push({from: oldPath, to: newPath, status: 301})
    }

    if (!opts.apply) {
      console.log(`   [DRY-RUN] ${title} -> ${newPath}${featuredUrl ? ' (punya gambar)' : ''}`)
      continue
    }

    let finalImageUrl: string | null = featuredUrl
    if (featuredUrl && !opts.skipImages) {
      const localUrl = await downloadImage(featuredUrl)
      if (localUrl) {
        finalImageUrl = localUrl
        downloadedImages += 1
      }
    }

    let authorId = (post.author ? authorIdMap.get(post.author) : undefined) ?? null
    if (!authorId) {
      const embeddedAuthor = post._embedded?.author?.[0]
      if (embeddedAuthor?.name) {
        const aSlug = toSlug(embeddedAuthor.slug || embeddedAuthor.name)
        if (aSlug) {
          const savedAuthor = await prisma.author.upsert({
            where: {slug: aSlug},
            update: {name: decodeHtmlEntities(embeddedAuthor.name)},
            create: {
              name: decodeHtmlEntities(embeddedAuthor.name),
              slug: aSlug,
              bio: embeddedAuthor.description ? stripHtml(embeddedAuthor.description) : null,
            },
          })
          authorId = savedAuthor.id
          if (post.author) authorIdMap.set(post.author, savedAuthor.id)
        }
      }
    }
    if (!authorId) authorId = defaultAuthorId

    const categoryId =
      (post.categories || [])
        .map((id) => categoryIdMap.get(id))
        .find((id): id is string => Boolean(id)) ?? null

    const tagIds = (post.tags || [])
      .map((id) => tagIdMap.get(id))
      .filter((id): id is string => Boolean(id))

    const existing = await prisma.article.findUnique({where: {slug}, select: {id: true}})
    await prisma.article.upsert({
      where: {slug},
      update: {
        title,
        excerpt,
        contentHtml,
        mainImageUrl: finalImageUrl,
        mainImageAlt: featuredAlt,
        status: post.status === 'publish' ? ArticleStatus.PUBLISHED : ArticleStatus.DRAFT,
        publishedAt: publishedDate,
        categoryId,
        authorId,
        tags: {set: tagIds.map((id) => ({id}))},
      },
      create: {
        title,
        slug,
        excerpt,
        contentHtml,
        mainImageUrl: finalImageUrl,
        mainImageAlt: featuredAlt,
        status: post.status === 'publish' ? ArticleStatus.PUBLISHED : ArticleStatus.DRAFT,
        publishedAt: publishedDate,
        categoryId,
        authorId,
        tags: {connect: tagIds.map((id) => ({id}))},
      },
    })

    if (existing) updated += 1
    else created += 1
  }

  if (opts.redirectsOut && redirects.length > 0) {
    const outPath = path.resolve(process.cwd(), opts.redirectsOut)
    await writeFile(outPath, JSON.stringify(redirects, null, 2), 'utf8')
    console.log(`\nPeta redirect 301 disimpan ke: ${outPath} (${redirects.length} entri)`)
  }

  console.log('')
  if (opts.apply) {
    console.log(`Selesai! Artikel baru: ${created}, diperbarui: ${updated}, gambar diunduh: ${downloadedImages}.`)
  } else {
    console.log(`DRY-RUN selesai (${wpPosts.length} artikel dipindai). Tidak ada data yang diubah.`)
    console.log('Tambahkan flag --apply jika sudah siap menulis ke PostgreSQL.')
  }
}

main()
  .catch((err) => {
    console.error('Migrasi gagal:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
