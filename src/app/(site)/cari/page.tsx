import type {Metadata} from 'next'
import {searchArticles} from '@/lib/db-queries'
import {SITE_NAME} from '@/lib/constants'
import ArticleCard from '@/components/ui/ArticleCard'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{q?: string}>
}): Promise<Metadata> {
  const {q} = await searchParams
  const query = q?.trim()
  return {
    title: query ? `Hasil pencarian: ${query}` : 'Cari Berita',
    description: `Cari artikel berita lokal Kota Depok, nasional, dan internasional di ${SITE_NAME}`,
    robots: {index: false, follow: true},
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{q?: string}>
}) {
  const {q} = await searchParams
  const query = q?.trim() || ''
  const posts = query ? await searchArticles(query) : []

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-serif text-3xl font-black mb-6">Cari Berita</h1>

      <form action="/cari" method="get" className="flex gap-2 max-w-xl mb-10">
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Cari berita Kota Depok, nasional, atau dunia..."
          className="flex-1 border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:border-brand"
        />
        <button
          type="submit"
          className="bg-brand hover:bg-brand-dark text-white font-bold px-6 py-2.5 text-sm transition-colors"
        >
          Cari
        </button>
      </form>

      {query ? (
        <>
          <p className="text-sm text-gray-500 mb-6">
            Ditemukan <strong>{posts.length}</strong> hasil untuk &ldquo;{query}&rdquo;
          </p>
          {posts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {posts.map((post) => (
                <ArticleCard key={post._id} article={post} size="medium" />
              ))}
            </div>
          ) : (
            <p className="text-gray-500">Tidak ada berita yang cocok dengan kata kunci tersebut.</p>
          )}
        </>
      ) : (
        <p className="text-gray-500">Masukkan kata kunci di kolom pencarian di atas.</p>
      )}
    </main>
  )
}
