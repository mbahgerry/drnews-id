import ArticleCard from './ArticleCard'
import type {ArticleCard as ArticleCardType} from '@/types'

// List vertikal (1 kolom) -- dipakai untuk sidebar "trending" atau daftar ringkas,
// beda dari grid 3 kolom yang dipakai di homepage/section kategori.
export default function ArticleList({articles}: {articles: ArticleCardType[]}) {
  return (
    <div className="flex flex-col gap-6">
      {articles.map((a) => (
        <ArticleCard key={a._id} article={a} size="small" />
      ))}
    </div>
  )
}
