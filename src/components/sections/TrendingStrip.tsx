import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import {getTrendingPosts} from '@/lib/db-queries'
import type {ArticleCard} from '@/types'

// Strip Sorotan Pilihan bergambar (4 kolom di desktop) pada latar abu-abu lembut
// agar ritme visual beranda modern ala Katadata/Kompas/Tempo dan bebas duplikat hero.
export default async function TrendingStrip({
  posts: providedPosts,
  excludeIds = [],
}: {
  posts?: ArticleCard[]
  excludeIds?: string[]
}) {
  const posts = providedPosts ?? (await getTrendingPosts(4, excludeIds).catch(() => []))
  const items = posts.slice(0, 4)
  if (items.length === 0) return null

  return (
    <section className="bg-slate-50 border-y border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <span className="inline-block w-1.5 h-4 bg-brand rounded-xs" aria-hidden="true" />
            <h2 className="font-serif text-sm font-black uppercase tracking-wider text-ink">
              Sorotan Pilihan
            </h2>
          </div>
          <Link
            href="/artikel"
            className="text-xs font-bold uppercase tracking-wide text-brand hover:underline"
          >
            Indeks Berita →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((post) => {
            const thumbSrc = imageUrl(post.mainImage, 480, 300)
            return (
              <article key={post._id} className="group">
                <Link href={`/artikel/${post.slug}`} className="block">
                  <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden bg-slate-200/70 ring-1 ring-black/5 mb-3">
                    {thumbSrc && (
                      <Image
                        src={thumbSrc}
                        alt={post.mainImage?.alt || post.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mb-1">
                    {post.category && (
                      <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                        {post.category.title}
                      </span>
                    )}
                    {post.publishedAt && (
                      <time dateTime={post.publishedAt} className="text-[11px] text-slate-500">
                        · {formatDateShort(post.publishedAt)}
                      </time>
                    )}
                  </div>
                  <h3 className="font-serif text-[15px] font-bold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">
                    {post.title}
                  </h3>
                </Link>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
