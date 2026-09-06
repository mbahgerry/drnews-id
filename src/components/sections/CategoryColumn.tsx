import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import type {CategoryGroup} from '@/types'

// Satu kategori = satu kolom mandiri: artikel pertama tampil dengan gambar,
// sisanya teks saja dipisah garis tipis. Dipakai berdampingan (2 kategori BEDA
// per baris) di homepage -- bukan 1 kategori yang artikelnya dipecah jadi grid,
// seperti CategorySection versi sebelumnya.
export default function CategoryColumn({category}: {category: CategoryGroup}) {
  if (!category.posts || category.posts.length === 0) return null
  const [first, ...rest] = category.posts
  const firstImage = imageUrl(first.mainImage, 600, 375)

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-2xl font-black tracking-tight">{category.title}</h2>
        <Link
          href={`/kategori/${category.slug}`}
          className="text-xs font-bold uppercase text-brand hover:underline shrink-0"
        >
          Lihat Semua →
        </Link>
      </div>

      <article className="group mb-4">
        <Link href={`/artikel/${first.slug}`}>
          <div className="relative w-full aspect-[16/10] mb-3 overflow-hidden bg-gray-100">
            {firstImage && (
              <Image
                src={firstImage}
                alt={first.mainImage?.alt || first.title}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            )}
          </div>
          <span className="text-xs font-bold uppercase tracking-wide text-brand">
            {first.category?.title}
          </span>
          <h3 className="font-serif text-lg font-black leading-snug mt-1 group-hover:text-brand transition-colors">
            {first.title}
          </h3>
        </Link>
      </article>

      <div className="flex flex-col">
        {rest.map((post) => (
          <article key={post._id} className="pt-4 mt-4 border-t border-gray-200">
            <Link href={`/artikel/${post.slug}`} className="group">
              <span className="text-xs font-bold uppercase tracking-wide text-brand">
                {post.category?.title}
              </span>
              <h3 className="font-serif font-bold leading-snug mt-1 group-hover:text-brand transition-colors">
                {post.title}
              </h3>
            </Link>
          </article>
        ))}
      </div>
    </div>
  )
}
