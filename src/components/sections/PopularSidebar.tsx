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
      <h2 className="font-serif text-xl font-black mb-4">Populer</h2>
      <ol className="flex flex-col">
        {posts.map((post, i) => (
          <li key={post._id} className={i > 0 ? 'pt-4 mt-4 border-t border-brand/30' : ''}>
            <Link href={`/artikel/${post.slug}`} className="font-serif font-bold leading-snug hover:text-brand transition-colors">
              {post.title}
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
