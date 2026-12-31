import {ArticleStatus, type Prisma} from '@prisma/client'
import {prisma} from './prisma'
import type {ArticleCard, ArticleDetail, CategoryGroup, TrendingInsight} from '@/types'

function publicArticleWhere(now = new Date()): Prisma.ArticleWhereInput {
  return {
    OR: [
      {status: ArticleStatus.PUBLISHED},
      {status: ArticleStatus.SCHEDULED, publishedAt: {lte: now}},
    ],
  }
}

function isArticlePublic(
  article: {status: ArticleStatus; publishedAt: Date | null},
  now = new Date(),
): boolean {
  if (article.status === ArticleStatus.PUBLISHED) return true
  if (article.status === ArticleStatus.SCHEDULED && article.publishedAt && article.publishedAt <= now) {
    return true
  }
  return false
}

const cardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  mainImageUrl: true,
  mainImageAlt: true,
  publishedAt: true,
  author: {select: {name: true, slug: true}},
  category: {select: {title: true, slug: true}},
} as const

type CardRow = {
  id: string
  title: string
  slug: string
  excerpt: string
  mainImageUrl: string | null
  mainImageAlt: string | null
  publishedAt: Date | null
  author: {name: string; slug: string} | null
  category: {title: string; slug: string} | null
}

function cleanExcerpt(text: string): string {
  return text
    .replace(/^(?:dataradio\.id|dr\s*news)\s*[|–—:-]\s*/i, '')
    .trim()
}

function mapCard(row: CardRow): ArticleCard {
  return {
    _id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: cleanExcerpt(row.excerpt),
    mainImage: row.mainImageUrl ? {url: row.mainImageUrl, alt: row.mainImageAlt || row.title} : null,
    publishedAt: (row.publishedAt ?? new Date()).toISOString(),
    author: row.author,
    category: row.category,
  }
}

export async function getCategories() {
  const rows = await prisma.category.findMany({
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      sortOrder: true,
      _count: {
        select: {
          articles: {where: publicArticleWhere()},
        },
      },
    },
  })

  // Kategori utama yang diberi sortOrder > 0 selalu di depan (urut sortOrder asc).
  // Sisanya (sortOrder === 0, mis. hasil impor WordPress) hanya ditampilkan di navigasi
  // jika punya artikel terbit, diurutkan dari yang paling banyak artikelnya.
  return rows
    .filter((row) => row.sortOrder > 0 || row._count.articles > 0)
    .sort((a, b) => {
      const aPrimary = a.sortOrder > 0
      const bPrimary = b.sortOrder > 0
      if (aPrimary && bPrimary) {
        return a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)
      }
      if (aPrimary) return -1
      if (bPrimary) return 1
      return b._count.articles - a._count.articles || a.title.localeCompare(b.title)
    })
    .map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description,
      sortOrder: row.sortOrder,
    }))
}

export async function getBreakingNews() {
  const items = await prisma.breakingNewsItem.findMany({
    where: {isActive: true},
    orderBy: [{sortOrder: 'asc'}, {createdAt: 'desc'}],
    include: {article: {select: {slug: true}}},
  })
  return items.map((item) => ({
    _key: item.id,
    text: item.text,
    link: item.article?.slug,
  }))
}

export async function getHomepageData(): Promise<{
  headline: ArticleCard | null
  latestPosts: ArticleCard[]
  categories: CategoryGroup[]
}> {
  const publishedWhere = publicArticleWhere()

  const [headlineRow, latestRows, categoryRows] = await Promise.all([
    prisma.article.findFirst({
      where: {...publishedWhere, isHeadline: true},
      orderBy: {publishedAt: 'desc'},
      select: cardSelect,
    }),
    prisma.article.findMany({
      where: publishedWhere,
      orderBy: {publishedAt: 'desc'},
      take: 24,
      select: cardSelect,
    }),
    prisma.category.findMany({
      orderBy: [{sortOrder: 'asc'}, {title: 'asc'}],
      select: {
        title: true,
        slug: true,
        articles: {
          where: publishedWhere,
          orderBy: {publishedAt: 'desc'},
          take: 7,
          select: cardSelect,
        },
      },
    }),
  ])

  return {
    headline: headlineRow ? mapCard(headlineRow) : null,
    latestPosts: latestRows.map(mapCard),
    categories: categoryRows.map((c) => ({
      title: c.title,
      slug: c.slug,
      posts: c.articles.map(mapCard),
    })),
  }
}

export async function getTrendingPosts(limit = 5, excludeIds: string[] = []): Promise<ArticleCard[]> {
  const rows = await prisma.article.findMany({
    where: {AND: [publicArticleWhere(), ...(excludeIds.length > 0 ? [{id: {notIn: excludeIds}}] : [])]},
    orderBy: [{viewCount: 'desc'}, {publishedAt: 'desc'}],
    take: limit,
    select: cardSelect,
  })
  if (rows.length < limit && excludeIds.length > 0) {
    const fallback = await prisma.article.findMany({
      where: {AND: [publicArticleWhere(), {id: {notIn: rows.map((r) => r.id)}}]},
      orderBy: [{viewCount: 'desc'}, {publishedAt: 'desc'}],
      take: limit - rows.length,
      select: cardSelect,
    })
    return [...rows, ...fallback].map(mapCard)
  }
  return rows.map(mapCard)
}

export async function getTrendingInsights(limit = 4): Promise<TrendingInsight[]> {
  const rows = await prisma.article.findMany({
    where: {AND: [publicArticleWhere(), {isTrending: true, aiInsight: {not: null}}]},
    orderBy: {publishedAt: 'desc'},
    take: limit,
    select: {...cardSelect, aiInsight: true},
  })
  return rows
    .filter((r) => Boolean(r.aiInsight?.trim()))
    .map((r) => ({
      ...mapCard(r),
      aiInsight: r.aiInsight!,
    }))
}

export async function getPaginatedArticles(start: number, end: number) {
  const take = Math.max(1, end - start)
  const [rows, total] = await Promise.all([
    prisma.article.findMany({
      where: publicArticleWhere(),
      orderBy: {publishedAt: 'desc'},
      skip: start,
      take,
      select: cardSelect,
    }),
    prisma.article.count({where: publicArticleWhere()}),
  ])
  return {posts: rows.map(mapCard), total}
}

export async function getArticleBySlug(slug: string, includeDraft = false): Promise<
  (ArticleDetail & {contentHtml: string; status: string}) | null
> {
  const row = await prisma.article.findUnique({
    where: {slug},
    include: {
      category: {select: {id: true, title: true, slug: true}},
      author: {select: {name: true, slug: true, imageUrl: true, bio: true}},
      tags: {select: {title: true, slug: true}},
    },
  })

  if (!row) return null
  if (!includeDraft && !isArticlePublic(row)) return null

  const stopWords = new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'dengan', 'pada', 'adalah', 'itu', 'ini',
    'dalam', 'akan', 'juga', 'atau', 'oleh', 'tidak', 'bisa', 'sudah', 'telah', 'lebih',
    'satu', 'dua', 'tiga', 'saat', 'karena', 'sebagai', 'seperti', 'hingga', 'tentang',
    'antara', 'masih', 'kami', 'kita', 'mereka', 'bahwa', 'agar', 'namun', 'serta', 'para',
    'bagi', 'oleh', 'atas', 'bawah', 'lain', 'baru', 'jadi', 'kata', 'ujar', 'sebut',
    'dataradio', 'news', 'kota', 'depok',
  ])

  const tokenize = (text: string): Set<string> => {
    const words = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !stopWords.has(w))
    return new Set(words)
  }

  const targetTokens = tokenize(`${row.title} ${row.excerpt}`)
  const targetTagSlugs = new Set(row.tags.map((t) => t.slug))

  const candidates = await prisma.article.findMany({
    where: {AND: [publicArticleWhere(), {id: {not: row.id}}]},
    orderBy: {publishedAt: 'desc'},
    take: 60,
    select: {
      ...cardSelect,
      categoryId: true,
      tags: {select: {slug: true}},
    },
  })

  const scored = candidates.map((cand, index) => {
    let score = 0
    // Skor kesamaan tag (paling kuat karena kurasi editorial)
    for (const tag of cand.tags) {
      if (targetTagSlugs.has(tag.slug)) score += 4
    }
    // Skor kategori sama
    if (row.categoryId && cand.categoryId === row.categoryId) {
      score += 2.5
    }
    // Skor kesamaan makna kata kunci judul & ringkasan
    if (targetTokens.size > 0) {
      const candTokens = tokenize(`${cand.title} ${cand.excerpt}`)
      let overlap = 0
      for (const token of candTokens) {
        if (targetTokens.has(token)) overlap += 1
      }
      score += overlap * 1.5
    }
    // Tie-breaker halus agar berita terbaru sedikit lebih diutamakan
    score += Math.max(0, (60 - index) / 600)
    return {cand, score}
  })

  scored.sort((a, b) => b.score - a.score)
  const relatedRows = scored.slice(0, 3).map((item) => item.cand)

  return {
    _id: row.id,
    title: row.title,
    publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
    _updatedAt: row.updatedAt.toISOString(),
    excerpt: row.excerpt,
    mainImage: row.mainImageUrl ? {url: row.mainImageUrl, alt: row.mainImageAlt || row.title} : null,
    body: [],
    contentHtml: row.contentHtml,
    status: row.status,
    videoEmbed: row.videoEmbed || undefined,
    twitterEmbed: row.twitterEmbed || undefined,
    category: row.category ? {title: row.category.title, slug: row.category.slug} : null,
    author: row.author
      ? {
          name: row.author.name,
          slug: row.author.slug,
          image: row.author.imageUrl ? {url: row.author.imageUrl, alt: row.author.name} : null,
          bio: row.author.bio || undefined,
        }
      : null,
    tags: row.tags,
    seo: {
      metaTitle: row.metaTitle || undefined,
      metaDescription: row.metaDescription || undefined,
      noIndex: row.noIndex,
    },
    relatedArticles: relatedRows.map(mapCard),
  }
}

export async function getCategoryWithPosts(slug: string) {
  const category = await prisma.category.findUnique({
    where: {slug},
    select: {
      title: true,
      slug: true,
      description: true,
      articles: {
        where: publicArticleWhere(),
        orderBy: {publishedAt: 'desc'},
        select: cardSelect,
      },
    },
  })
  if (!category) return {category: null, posts: [] as ArticleCard[]}
  return {
    category: {title: category.title, slug: category.slug, description: category.description},
    posts: category.articles.map(mapCard),
  }
}

export async function getAuthorWithPosts(slug: string) {
  const author = await prisma.author.findUnique({
    where: {slug},
    select: {
      name: true,
      slug: true,
      bio: true,
      imageUrl: true,
      articles: {
        where: publicArticleWhere(),
        orderBy: {publishedAt: 'desc'},
        select: cardSelect,
      },
    },
  })
  if (!author) return {author: null, posts: [] as ArticleCard[]}
  return {
    author: {
      name: author.name,
      slug: author.slug,
      bio: author.bio || undefined,
      image: author.imageUrl ? {url: author.imageUrl, alt: author.name} : null,
    },
    posts: author.articles.map(mapCard),
  }
}

export async function getTagWithPosts(slug: string) {
  const tag = await prisma.tag.findUnique({
    where: {slug},
    select: {
      title: true,
      slug: true,
      articles: {
        where: publicArticleWhere(),
        orderBy: {publishedAt: 'desc'},
        select: cardSelect,
      },
    },
  })
  if (!tag) return {tag: null, posts: [] as ArticleCard[]}
  return {
    tag: {title: tag.title, slug: tag.slug},
    posts: tag.articles.map(mapCard),
  }
}

export async function searchArticles(query: string): Promise<ArticleCard[]> {
  const q = query.trim()
  if (!q) return []
  const rows = await prisma.article.findMany({
    where: {
      AND: [
        publicArticleWhere(),
        {
          OR: [
            {title: {contains: q, mode: 'insensitive'}},
            {excerpt: {contains: q, mode: 'insensitive'}},
            {contentHtml: {contains: q, mode: 'insensitive'}},
          ],
        },
      ],
    },
    orderBy: {publishedAt: 'desc'},
    take: 24,
    select: cardSelect,
  })
  return rows.map(mapCard)
}

export async function getSitemapData() {
  const [posts, categories, tags, authors] = await Promise.all([
    prisma.article.findMany({
      where: {AND: [publicArticleWhere(), {noIndex: false}]},
      select: {slug: true, updatedAt: true},
    }),
    prisma.category.findMany({select: {slug: true}}),
    prisma.tag.findMany({select: {slug: true}}),
    prisma.author.findMany({select: {slug: true}}),
  ])
  return {
    posts: posts.map((p) => ({slug: p.slug, updatedAt: p.updatedAt.toISOString()})),
    categories,
    tags,
    authors,
  }
}

export async function getNewsSitemapPosts() {
  const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000)
  const posts = await prisma.article.findMany({
    where: {AND: [publicArticleWhere(), {noIndex: false, publishedAt: {gte: twoDaysAgo}}]},
    orderBy: {publishedAt: 'desc'},
    take: 1000,
    select: {slug: true, title: true, publishedAt: true},
  })
  return posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    publishedAt: (p.publishedAt ?? new Date()).toISOString(),
  }))
}

export async function getRssPosts(limit = 30) {
  const posts = await prisma.article.findMany({
    where: {AND: [publicArticleWhere(), {noIndex: false}]},
    orderBy: {publishedAt: 'desc'},
    take: limit,
    select: {
      title: true,
      slug: true,
      excerpt: true,
      mainImageUrl: true,
      publishedAt: true,
      createdAt: true,
      category: {select: {title: true}},
      author: {select: {name: true}},
    },
  })
  return posts.map((p) => ({
    title: p.title,
    slug: p.slug,
    excerpt: cleanExcerpt(p.excerpt),
    mainImageUrl: p.mainImageUrl,
    publishedAt: (p.publishedAt ?? p.createdAt).toUTCString(),
    category: p.category?.title || null,
    author: p.author?.name || null,
  }))
}
