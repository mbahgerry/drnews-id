import Link from 'next/link'
import ArticleList from '@/components/ui/ArticleList'
import type {ArticleCard as ArticleCardType} from '@/types'

export default function LatestNews({articles}: {articles: ArticleCardType[]}) {
  if (articles.length === 0) return null

  return (
    <section className="mb-12 pb-8 border-b border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold uppercase tracking-widest">Terbaru</h2>
        <Link href="/artikel" className="text-xs font-semibold text-gray-500 hover:text-brand">
          Lihat Semua →
        </Link>
      </div>
      <ArticleList articles={articles} />
    </section>
  )
}
