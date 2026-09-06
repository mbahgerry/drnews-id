import ArticleCard from './ArticleCard'
import type {ArticleCard as ArticleCardType} from '@/types'

export default function RelatedArticles({articles}: {articles: ArticleCardType[]}) {
  if (!articles || articles.length === 0) return null

  return (
    <section className="mt-12 pt-8 border-t border-gray-200">
      <h2 className="text-sm font-bold uppercase tracking-widest mb-6">Artikel Terkait</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {articles.map((a) => (
          <ArticleCard key={a._id} article={a} size="small" />
        ))}
      </div>
    </section>
  )
}
