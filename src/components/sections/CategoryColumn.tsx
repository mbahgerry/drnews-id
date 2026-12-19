import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import type {CategoryGroup} from '@/types'

// Satu kategori = satu kolom editorial seimbang: 1 artikel utama bergambar +
// maks 3 judul berita berikutnya dengan tanggal terbit, tanpa mengulang label
// kategori yang sudah tertera di judul kolom.
export default function CategoryColumn({category}: {category: CategoryGroup}) {
  if (!category.posts || category.posts.length === 0) return null
  const [first, ...rest] = category.posts.slice(0, 4)
  const firstImage = imageUrl(first.mainImage, 640, 400)

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between pb-2.5 mb-4 border-b-2 border-ink">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block w-1.5 h-4 bg-brand rounded-xs shrink-0" aria-hidden="true" />
          <h2 className="font-serif text-base sm:text-lg font-black uppercase tracking-wide text-ink truncate">
            {category.title}
          </h2>
        </div>
        <Link
          href={`/kategori/${category.slug}`}
          className="text-xs font-bold uppercase tracking-wide text-brand hover:underline py-2 -my-2 pl-2 shrink-0"
        >
          Semua →
        </Link>
      </div>

      <article className="group mb-3">
        <Link href={`/artikel/${first.slug}`} className="block">
          <div className="relative w-full aspect-[16/10] mb-3 rounded-xl overflow-hidden bg-slate-100 ring-1 ring-black/5">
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
          {first.publishedAt && (
            <time dateTime={first.publishedAt} className="block text-[11px] font-medium text-slate-500 mb-1">
              {formatDateShort(first.publishedAt)}
            </time>
          )}
          <h3 className="font-serif text-[17px] font-black leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">
            {first.title}
          </h3>
          {first.excerpt && (
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
              {first.excerpt}
            </p>
          )}
        </Link>
      </article>

      {rest.length > 0 && (
        <div className="flex flex-col divide-y divide-slate-200/80 border-t border-slate-200/80">
          {rest.map((post) => (
            <article key={post._id} className="py-3 last:pb-0">
              <Link href={`/artikel/${post.slug}`} className="group block">
                {post.publishedAt && (
                  <time dateTime={post.publishedAt} className="block text-[11px] text-slate-500 mb-0.5">
                    {formatDateShort(post.publishedAt)}
                  </time>
                )}
                <h3 className="font-serif text-sm font-bold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-2">
                  {post.title}
                </h3>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
