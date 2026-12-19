import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import type {CategoryGroup} from '@/types'

// Seksi khusus berita lokal Kota Depok / Daerah (lebih dari 50% konten dataradio.id).
// Ditampilkan menonjol dengan aksen biru brand agar pembaca Depok langsung menemukan
// kabar wilayahnya sekaligus memperkuat sinyal SEO lokal.
export default function LocalSpotlight({category}: {category: CategoryGroup}) {
  if (!category.posts || category.posts.length === 0) return null

  const [lead, ...rest] = category.posts.slice(0, 4)
  const leadSrc = imageUrl(lead.mainImage, 800, 500)

  return (
    <section className="mb-12 pb-10 border-b border-gray-200">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3 mb-6 border-b-2 border-brand">
        <div className="flex items-center gap-3">
          <span className="inline-block w-1.5 h-7 bg-brand shrink-0" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-brand">
              Fokus Lokal
            </p>
            <h2 className="font-serif text-2xl font-black tracking-tight text-ink leading-none mt-0.5">
              Kota Depok &amp; {category.title}
            </h2>
          </div>
        </div>
        <Link
          href={`/kategori/${category.slug}`}
          className="text-xs font-bold uppercase tracking-wide text-brand hover:underline shrink-0"
        >
          Semua Berita {category.title} →
        </Link>
      </div>

      <div className={rest.length > 0 ? 'grid grid-cols-1 lg:grid-cols-12 gap-8' : ''}>
        <article className={rest.length > 0 ? 'lg:col-span-6 group' : 'group max-w-2xl'}>
          <Link href={`/artikel/${lead.slug}`} className="block">
            <div className="relative w-full aspect-[16/10] overflow-hidden bg-gray-100 mb-3">
              {leadSrc && (
                <Image
                  src={leadSrc}
                  alt={lead.mainImage?.alt || lead.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              )}
            </div>
            {lead.publishedAt && (
              <time dateTime={lead.publishedAt} className="text-xs text-gray-500 font-medium">
                {formatDateShort(lead.publishedAt)}
              </time>
            )}
            <h3 className="font-serif text-xl md:text-2xl font-black leading-snug text-ink mt-1 group-hover:text-brand transition-colors">
              {lead.title}
            </h3>
            {lead.excerpt && (
              <p className="mt-2 text-sm text-gray-600 leading-relaxed line-clamp-2">
                {lead.excerpt}
              </p>
            )}
          </Link>
        </article>

        {rest.length > 0 && (
          <div className="lg:col-span-6 flex flex-col divide-y divide-gray-200">
            {rest.map((post) => {
              const thumbSrc = imageUrl(post.mainImage, 400, 250)
              return (
                <article key={post._id} className="py-4 first:pt-0 last:pb-0">
                  <Link href={`/artikel/${post.slug}`} className="group flex gap-4 items-start">
                    {thumbSrc && (
                      <div className="relative w-28 sm:w-36 aspect-[16/10] shrink-0 overflow-hidden bg-gray-100">
                        <Image
                          src={thumbSrc}
                          alt={post.mainImage?.alt || post.title}
                          fill
                          sizes="(max-width: 640px) 112px, 144px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      {post.publishedAt && (
                        <time dateTime={post.publishedAt} className="text-[11px] text-gray-500 font-medium">
                          {formatDateShort(post.publishedAt)}
                        </time>
                      )}
                      <h3 className="font-serif text-base font-bold leading-snug text-ink mt-0.5 group-hover:text-brand transition-colors line-clamp-3">
                        {post.title}
                      </h3>
                    </div>
                  </Link>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
