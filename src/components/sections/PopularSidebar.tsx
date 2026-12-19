import Link from 'next/link'
import {client} from '@/lib/sanity'
import {TRENDING_POSTS_QUERY} from '@/lib/queries'
import type {ArticleCard} from '@/types'

// Widget "Populer" -- kotak abu-abu dengan potongan diagonal kecil di kiri-atas,
// konsisten dengan motif diagonal yang sama dipakai di Hero. Ditempel sebagai
// sidebar di samping daftar section kategori (lihat page.tsx), bukan full-width
// seperti section lain -- supaya terasa "menonjol" dan berbeda dari konten sekitarnya.
export default async function PopularSidebar() {
  const posts: ArticleCard[] = await client.fetch(TRENDING_POSTS_QUERY)
  if (posts.length === 0) return null

  return (
    <div className="relative bg-gray-100 p-6 [clip-path:polygon(0_12px,12px_0,100%_0,100%_100%,0_100%)]">
      <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-brand">
        <h2 className="font-serif text-xl font-black tracking-tight text-ink">Populer</h2>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
          Teratas
        </span>
      </div>
      <ol className="flex flex-col divide-y divide-gray-200/90">
        {posts.map((post, i) => (
          <li key={post._id} className="py-4 first:pt-0 last:pb-0 flex gap-3.5 items-start">
            <span
              className="font-serif text-2xl font-black leading-none text-brand/80 tabular-nums shrink-0 w-7"
              aria-hidden="true"
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              {post.category && (
                <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5">
                  {post.category.title}
                </span>
              )}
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
