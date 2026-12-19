import Link from 'next/link'
import {getTrendingPosts} from '@/lib/db-queries'
import {formatDateShort} from '@/lib/utils'

// Widget "Terpopuler" bergaya newsroom modern: kartu rapi dengan nomor urut
// tabular biru brand, kategori, dan tanggal terbit.
export default async function PopularSidebar({excludeIds = []}: {excludeIds?: string[]}) {
  const posts = await getTrendingPosts(5, excludeIds).catch(() => [])
  if (posts.length === 0) return null

  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-6">
      <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-brand">
        <div className="flex items-center gap-2">
          <span className="inline-block w-1.5 h-4 bg-brand rounded-xs" aria-hidden="true" />
          <h2 className="font-serif text-lg font-black uppercase tracking-wide text-ink">
            Terpopuler
          </h2>
        </div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
          Top 5
        </span>
      </div>
      <ol className="flex flex-col divide-y divide-slate-200/80">
        {posts.map((post, i) => (
          <li key={post._id} className="py-3.5 first:pt-0 last:pb-0 flex gap-3.5 items-start">
            <span
              className="font-serif text-2xl font-black leading-none text-brand/85 tabular-nums shrink-0 w-7 pt-0.5"
              aria-hidden="true"
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                {post.category && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand">
                    {post.category.title}
                  </span>
                )}
                {post.publishedAt && (
                  <time dateTime={post.publishedAt} className="text-[10px] text-slate-500">
                    · {formatDateShort(post.publishedAt)}
                  </time>
                )}
              </div>
              <Link
                href={`/artikel/${post.slug}`}
                className="font-serif text-sm font-bold leading-snug text-ink hover:text-brand transition-colors line-clamp-3"
              >
                {post.title}
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
