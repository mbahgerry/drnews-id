import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {getPaginatedArticles} from '@/lib/db-queries'
import {ARTICLES_PER_PAGE, SITE_NAME} from '@/lib/constants'
import ArticleCard from '@/components/ui/ArticleCard'
import Pagination from '@/components/ui/Pagination'

export const dynamic = 'force-dynamic'

function parsePage(value?: string): number {
  const parsed = Number.parseInt(value || '1', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{page?: string}>
}): Promise<Metadata> {
  const {page} = await searchParams
  const currentPage = parsePage(page)
  return {
    title: currentPage > 1 ? `Semua Artikel — Halaman ${currentPage}` : 'Semua Artikel',
    description: `Kumpulan seluruh artikel berita dari ${SITE_NAME}`,
    alternates: {canonical: currentPage > 1 ? `/artikel?page=${currentPage}` : '/artikel'},
  }
}

export default async function AllArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{page?: string}>
}) {
  const {page: pageParam} = await searchParams
  const currentPage = parsePage(pageParam)
  const start = (currentPage - 1) * ARTICLES_PER_PAGE
  const end = start + ARTICLES_PER_PAGE

  const {posts, total: totalCount} = await getPaginatedArticles(start, end)
  const totalPages = Math.max(1, Math.ceil(totalCount / ARTICLES_PER_PAGE))

  if (currentPage > totalPages) notFound()

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-serif text-3xl font-black mb-8">Semua Artikel</h1>
      {posts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {posts.map((post) => (
            <ArticleCard key={post._id} article={post} size="medium" />
          ))}
        </div>
      ) : (
        <p className="text-gray-500">Belum ada artikel yang dipublikasikan.</p>
      )}
      <Pagination currentPage={currentPage} totalPages={totalPages} basePath="/artikel" />
    </main>
  )
}
