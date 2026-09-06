import type {Metadata} from 'next'
import {client} from '@/lib/sanity'
import {SEARCH_POSTS_QUERY} from '@/lib/queries'
import ArticleCard from '@/components/ui/ArticleCard'
import type {ArticleCard as ArticleCardType} from '@/types'

// Halaman hasil pencarian sengaja di-noindex: isinya berubah-ubah mengikuti query
// dan tidak punya nilai SEO sendiri (malah berpotensi dianggap thin content oleh Google).
export const metadata: Metadata = {
  title: 'Pencarian',
  robots: {index: false, follow: true},
}

// Pencarian pakai operator GROQ `match` (full-text sederhana, dengan wildcard `*`)
// terhadap field title & excerpt. Cukup untuk skala saat ini -- kalau nanti volume
// artikel sudah sangat besar dan butuh fitur pencarian lebih canggih (typo-tolerant,
// relevance ranking, dll), baru pertimbangkan Algolia/Typesense sebagai upgrade.
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{q?: string}>
}) {
  const {q} = await searchParams
  const query = (q || '').trim()

  const results: ArticleCardType[] = query ? await client.fetch(SEARCH_POSTS_QUERY, {q: query}) : []

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <form action="/cari" method="get" className="mb-8">
        <div className="flex gap-2 max-w-xl">
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="Cari artikel..."
            autoFocus
            className="flex-1 border border-gray-300 px-4 py-2 text-base focus:outline-none focus:border-brand"
          />
          <button type="submit" className="bg-brand text-white px-6 py-2 font-semibold hover:bg-brand-dark">
            Cari
          </button>
        </div>
      </form>

      {query && (
        <p className="text-sm text-gray-500 mb-6">
          {results.length > 0
            ? `Menampilkan ${results.length} hasil untuk "${query}"`
            : `Tidak ada hasil untuk "${query}"`}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {results.map((post) => (
          <ArticleCard key={post._id} article={post} size="medium" />
        ))}
      </div>
    </main>
  )
}
