import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {getTrendingInsights} from '@/lib/db-queries'

// Section AI-powered di homepage: "Berita dan Wawasan yang Sedang Tren".
export default async function TrendingInsights() {
  const posts = await getTrendingInsights(4).catch(() => [])
  if (posts.length === 0) return null

  return (
    <section className="mb-12 pb-10 border-b border-slate-200">
      <div className="flex items-center gap-2.5 mb-5">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-brand/10 text-brand">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
          </svg>
        </span>
        <h2 className="font-serif text-sm font-black uppercase tracking-wider text-ink">
          Wawasan &amp; Analisis Singkat
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {posts.map((post) => {
          const src = imageUrl(post.mainImage, 240, 240)
          return (
            <Link
              key={post._id}
              href={`/artikel/${post.slug}`}
              className="group flex gap-4 p-4 rounded-xl border border-slate-200/90 bg-gradient-to-br from-slate-50/80 to-white hover:border-brand/40 hover:shadow-sm transition-all"
            >
              <div className="relative w-24 h-24 shrink-0 bg-slate-100 rounded-lg overflow-hidden ring-1 ring-black/5">
                {src && (
                  <Image
                    src={src}
                    alt={post.mainImage?.alt || post.title}
                    fill
                    sizes="96px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-serif text-[15px] font-bold leading-snug text-ink group-hover:text-brand transition-colors mb-1.5 line-clamp-2">
                  {post.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                  &ldquo;{post.aiInsight}&rdquo;
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
