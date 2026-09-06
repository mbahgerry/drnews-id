import Link from 'next/link'
import Image from 'next/image'
import {client, imageUrl} from '@/lib/sanity'
import {TRENDING_INSIGHTS_QUERY} from '@/lib/queries'
import type {TrendingInsight} from '@/types'

// Section AI-powered di homepage: "Berita dan Wawasan yang Sedang Tren".
// Beda dari section kategori biasa -- di sini yang ditampilkan bukan excerpt artikel,
// tapi `aiInsight` (kalimat insight yang dibuat lewat tombol "Buat Insight AI" di Studio).
// Editor yang memutuskan artikel mana yang masuk sini lewat toggle `isTrending`,
// AI cuma bertugas menulis kalimat insight-nya -- kurasi tetap di tangan manusia.
export default async function TrendingInsights() {
  const posts: TrendingInsight[] = await client.fetch(TRENDING_INSIGHTS_QUERY)
  if (posts.length === 0) return null

  return (
    <section className="mb-12 pb-8 border-b border-gray-200">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs">✨</span>
        <h2 className="text-sm font-bold uppercase tracking-widest">
          Berita dan Wawasan yang Sedang Tren
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {posts.map((post) => {
          const src = imageUrl(post.mainImage, 200, 200)
          return (
          <Link
            key={post._id}
            href={`/artikel/${post.slug}`}
            className="flex gap-4 p-4 rounded-lg border border-gray-200 hover:border-brand transition-colors"
          >
            <div className="relative w-24 h-24 shrink-0 bg-gray-100 rounded-md overflow-hidden">
              {src && (
                <Image
                  src={src}
                  alt={post.mainImage?.alt || post.title}
                  fill
                  sizes="96px"
                  className="object-cover rounded-md"
                />
              )}
            </div>
            <div>
              <h3 className="font-serif font-bold leading-snug mb-1">{post.title}</h3>
              <p className="text-sm text-gray-600 italic">&ldquo;{post.aiInsight}&rdquo;</p>
            </div>
          </Link>
          )
        })}
      </div>
    </section>
  )
}
