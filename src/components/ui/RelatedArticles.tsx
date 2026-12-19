import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import type {ArticleCard as ArticleCardType} from '@/types'

// Mobile: daftar horizontal ringkas (thumbnail kiri, judul kanan) agar 3 berita terkait
// muat rapi dalam 1 layar HP. Desktop (md+): grid 3 kolom bergambar.
export default function RelatedArticles({articles}: {articles: ArticleCardType[]}) {
  if (!articles || articles.length === 0) return null

  return (
    <section className="mt-10 sm:mt-12 pt-7 sm:pt-8 border-t border-slate-200">
      <div className="flex items-center gap-2 mb-5">
        <span className="inline-block w-1.5 h-4 bg-brand rounded-xs" aria-hidden="true" />
        <h2 className="font-serif text-sm font-black uppercase tracking-wider text-ink">
          Artikel Terkait
        </h2>
      </div>

      <div className="flex flex-col divide-y divide-slate-200/80 md:grid md:grid-cols-3 md:gap-6 md:divide-y-0">
        {articles.map((a) => {
          const src = imageUrl(a.mainImage, 480, 300)
          return (
            <article key={a._id} className="group py-3.5 first:pt-0 last:pb-0 md:py-0">
              <Link href={`/artikel/${a.slug}`} className="flex gap-3.5 items-start md:block">
                {src && (
                  <div className="relative w-28 aspect-[16/10] shrink-0 md:w-full rounded-lg md:rounded-xl overflow-hidden bg-slate-100 ring-1 ring-black/5 md:mb-3">
                    <Image
                      src={src}
                      alt={a.mainImage?.alt || a.title}
                      fill
                      sizes="(max-width: 768px) 112px, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    {a.category && (
                      <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                        {a.category.title}
                      </span>
                    )}
                    {a.publishedAt && (
                      <time dateTime={a.publishedAt} className="text-[11px] text-slate-500">
                        · {formatDateShort(a.publishedAt)}
                      </time>
                    )}
                  </div>
                  <h3 className="font-serif text-[14.5px] md:text-[15px] font-bold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">
                    {a.title}
                  </h3>
                </div>
              </Link>
            </article>
          )
        })}
      </div>
    </section>
  )
}
