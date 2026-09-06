import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import type {ArticleCard as ArticleCardType} from '@/types'

type Props = {
  article: ArticleCardType
  size?: 'small' | 'medium' | 'large'
}

// Gaya kartu disederhanakan mengikuti id.mashable.com: TANPA sudut membulat besar,
// TANPA shadow -- murni mengandalkan tipografi tebal + whitespace. Satu-satunya
// interaksi visual adalah gambar yang sedikit zoom saat hover (group-hover:scale),
// bukan efek "terangkat"/shadow seperti gaya editorial sebelumnya.
export default function ArticleCard({article, size = 'medium'}: Props) {
  const isLarge = size === 'large'
  const aspect = isLarge ? 'aspect-[16/9]' : 'aspect-[4/3]'
  const titleClass = isLarge
    ? 'text-3xl md:text-5xl font-black leading-[1.05] tracking-tight'
    : size === 'medium'
      ? 'text-xl font-black leading-snug tracking-tight'
      : 'text-base font-bold leading-snug'

  const src = imageUrl(article.mainImage, isLarge ? 1600 : 600, isLarge ? 900 : 450)

  return (
    <article className="group">
      <Link href={`/artikel/${article.slug}`}>
        <div className={`relative w-full ${aspect} mb-3 overflow-hidden bg-gray-100`}>
          {src && (
            <Image
              src={src}
              alt={article.mainImage?.alt || article.title}
              fill
              sizes={isLarge ? '100vw' : '(max-width: 768px) 100vw, 33vw'}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              priority={isLarge}
            />
          )}
        </div>
        {article.category && (
          <span className="text-xs font-bold uppercase tracking-wide text-brand">
            {article.category.title}
          </span>
        )}
        <h3 className={`font-serif ${titleClass} mt-1 group-hover:text-brand transition-colors`}>
          {article.title}
        </h3>
      </Link>
      <p className="text-xs text-gray-500 mt-1.5">
        {article.author?.name} · {formatDateShort(article.publishedAt)}
      </p>
    </article>
  )
}
