import {notFound} from 'next/navigation'
import {client} from '@/lib/sanity'
import {ALL_POSTS_QUERY, ALL_POSTS_COUNT_QUERY} from '@/lib/queries'
import {ARTICLES_PER_PAGE, SITE_NAME} from '@/lib/constants'
import ArticleCard from '@/components/ui/ArticleCard'
import Pagination from '@/components/ui/Pagination'
import type {ArticleCard as ArticleCardType} from '@/types'
import type {Metadata} from 'next'

export const revalidate = 60

function parsePage(value?: string): number {
  const parsed = Number.parseInt(value || '1', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

// Judul & canonical dibuat sadar-halaman. Tanpa ini, /artikel?page=2 sampai ?page=N
// semuanya mengaku sebagai halaman yang sama persis dengan /artikel -- Google
// menganggapnya konten duplikat dan bisa memilih halaman yang salah untuk di-index.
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

  const [posts, totalCount]: [ArticleCardType[], number] = await Promise.all([
    client.fetch(ALL_POSTS_QUERY, {start, end}),
    client.fetch(ALL_POSTS_COUNT_QUERY),
  ])

  const totalPages = Math.max(1, Math.ceil(totalCount / ARTICLES_PER_PAGE))

  // Halaman di luar jangkauan (misal ?page=999) dulu tampil sebagai grid kosong
  // dengan status 200 -- "soft 404" yang ikut di-index Google. Sekarang 404 tegas.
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
