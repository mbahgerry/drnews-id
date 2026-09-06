import {client} from '@/lib/sanity'
import {ALL_POSTS_QUERY, ALL_POSTS_COUNT_QUERY} from '@/lib/queries'
import {ARTICLES_PER_PAGE} from '@/lib/constants'
import ArticleCard from '@/components/ui/ArticleCard'
import Pagination from '@/components/ui/Pagination'
import type {ArticleCard as ArticleCardType} from '@/types'
import type {Metadata} from 'next'

export const metadata: Metadata = {
  title: 'Semua Artikel',
  description: 'Kumpulan seluruh artikel berita dari Dataradio.id',
}

export const revalidate = 60

export default async function AllArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{page?: string}>
}) {
  const {page: pageParam} = await searchParams
  const currentPage = Math.max(1, parseInt(pageParam || '1', 10) || 1)
  const start = (currentPage - 1) * ARTICLES_PER_PAGE
  const end = start + ARTICLES_PER_PAGE

  const [posts, totalCount]: [ArticleCardType[], number] = await Promise.all([
    client.fetch(ALL_POSTS_QUERY, {start, end}),
    client.fetch(ALL_POSTS_COUNT_QUERY),
  ])

  const totalPages = Math.ceil(totalCount / ARTICLES_PER_PAGE)

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-serif text-3xl font-black mb-8">Semua Artikel</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {posts.map((post) => (
          <ArticleCard key={post._id} article={post} size="medium" />
        ))}
      </div>
      <Pagination currentPage={currentPage} totalPages={totalPages} basePath="/artikel" />
    </main>
  )
}
