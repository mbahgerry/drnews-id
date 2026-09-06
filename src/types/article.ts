export type ArticleCard = {
  _id: string
  title: string
  slug: string
  excerpt: string
  mainImage: any
  publishedAt: string
  author: {name: string; slug: string} | null
  category: {title: string; slug: string} | null
}

export type TrendingInsight = ArticleCard & {
  aiInsight: string
}

export type ArticleDetail = {
  _id: string
  title: string
  publishedAt: string
  _updatedAt: string
  excerpt: string
  mainImage: any
  body: any[]
  videoEmbed?: string
  twitterEmbed?: string
  category: {title: string; slug: string} | null
  author: {name: string; slug: string; image?: any; bio?: string} | null
  tags: {title: string; slug: string}[]
  seo?: {metaTitle?: string; metaDescription?: string; noIndex?: boolean}
  relatedArticles: ArticleCard[]
}
