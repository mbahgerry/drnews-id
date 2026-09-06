import Link from 'next/link'
import {client} from '@/lib/sanity'
import {TRENDING_POSTS_QUERY} from '@/lib/queries'
import type {ArticleCard} from '@/types'

// Strip gelap 3 kolom yang menempel langsung di bawah Hero -- meniru "dark section"
// di id.mashable.id yang muncul persis setelah hero, dengan eyebrow kategori terang
// dan garis vertikal tipis pemisah kolom. Beda dari TrendingInsights (yang pakai
// insight AI) -- section ini murni menampilkan artikel terbaru lintas kategori.
export default async function TrendingStrip() {
  const posts: ArticleCard[] = await client.fetch(TRENDING_POSTS_QUERY)
  const items = posts.slice(0, 3)
  if (items.length === 0) return null

  return (
    <section className="bg-ink text-white -mt-1">
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-brand/40">
        {items.map((post) => (
          <div key={post._id} className="md:px-8 first:md:pl-0">
            {post.category && (
              <span className="text-brand-light text-xs font-bold uppercase tracking-wider">
                {post.category.title}
              </span>
            )}
            <h3 className="mt-2">
              <Link href={`/artikel/${post.slug}`} className="font-serif text-lg font-black leading-snug hover:text-brand-light transition-colors">
                {post.title}
              </Link>
            </h3>
          </div>
        ))}
      </div>
    </section>
  )
}
