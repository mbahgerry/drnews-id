import Link from 'next/link'
import {client} from '@/lib/sanity'
import {TRENDING_POSTS_QUERY} from '@/lib/queries'
import {formatDateShort} from '@/lib/utils'
import type {ArticleCard as ArticleCardType} from '@/types'

// Section "Trending" -- untuk saat ini proxinya adalah artikel terbaru lintas kategori
// (lihat catatan di lib/queries.ts). Ditampilkan sebagai list bernomor, bukan grid,
// supaya terasa beda secara visual dari section kategori & cocok untuk sidebar.
export default async function TrendingNews() {
  const posts: ArticleCardType[] = await client.fetch(TRENDING_POSTS_QUERY)
  if (posts.length === 0) return null

  return (
    <aside className="mb-12 pb-8 border-b border-gray-200">
      <h2 className="text-sm font-bold uppercase tracking-widest mb-4">Terpopuler</h2>
      <ol className="flex flex-col gap-4">
        {posts.map((post, i) => (
          <li key={post._id} className="flex gap-3">
            <span className="font-serif text-2xl font-black text-gray-200 leading-none">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div>
              <Link href={`/artikel/${post.slug}`} className="font-semibold leading-snug hover:underline">
                {post.title}
              </Link>
              <p className="text-xs text-gray-500 mt-1">{formatDateShort(post.publishedAt)}</p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  )
}
