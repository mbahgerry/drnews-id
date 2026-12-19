import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import type {CategoryGroup} from '@/types'

// Seksi khusus berita lokal Kota Depok / Daerah (lebih dari 50% konten dataradio.id).
// Ditampilkan menonjol dengan aksen biru brand agar pembaca Depok langsung menemukan
// kabar wilayahnya sekaligus memperkuat sinyal SEO lokal.
export default function LocalSpotlight({
  category,
  href,
}: {
  category: CategoryGroup
  href?: string
}) {
  if (!category.posts || category.posts.length === 0) return null

  const [lead, ...rest] = category.posts.slice(0, 5)
  const leadSrc = imageUrl(lead.mainImage, 800, 500)
  const moreHref = href || `/kategori/${category.slug}`

  return (
    <section className="mb-8 pb-8 sm:mb-12 sm:pb-10 border-b border-slate-200">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-3 mb-5 sm:mb-6 border-b-2 border-brand">
        <div className="flex items-center gap-3">
          <span className="inline-block w-1.5 h-8 bg-brand rounded-xs shrink-0" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-brand">
              Fokus Lokal
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-black tracking-tight text-ink leading-tight">
              {category.title}
            </h2>
          </div>
        </div>
        <Link
          href={moreHref}
          className="text-xs font-bold uppercase tracking-wide text-brand hover:underline py-2 -my-2 shrink-0"
        >
          Semua Berita Depok →
        </Link>
      </div>

      <div className={rest.length > 0 ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start' : ''}>
        <article className={rest.length > 0 ? 'lg:col-span-6 group' : 'group max-w-2xl'}>
          <Link href={`/artikel/${lead.slug}`} className="block">
            <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 ring-1 ring-black/5 mb-4">
              {leadSrc && (
                <Image
                  src={leadSrc}
                  alt={lead.mainImage?.alt || lead.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              )}
            </div>
            <div className="flex items-center gap-2 mb-1.5">
              {lead.category && (
                <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                  {lead.category.title}
                </span>
              )}
              {lead.publishedAt && (
                <time dateTime={lead.publishedAt} className="text-xs text-slate-500 font-medium">
                  · {formatDateShort(lead.publishedAt)}
                </time>
              )}
            </div>
            <h3 className="font-serif text-xl md:text-2xl font-black leading-snug text-ink group-hover:text-brand transition-colors">
              {lead.title}
            </h3>
            {lead.excerpt && (
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed line-clamp-3">
                {lead.excerpt}
              </p>
            )}
          </Link>
        </article>

        {rest.length > 0 && (
          <div className="lg:col-span-6 flex flex-col divide-y divide-slate-200/80">
            {rest.map((post) => {
              const thumbSrc = imageUrl(post.mainImage, 400, 250)
              return (
                <article key={post._id} className="py-3.5 first:pt-0 last:pb-0">
                  <Link href={`/artikel/${post.slug}`} className="group flex gap-4 items-start">
                    {thumbSrc && (
                      <div className="relative w-28 sm:w-32 aspect-[16/10] shrink-0 rounded-lg overflow-hidden bg-slate-100 ring-1 ring-black/5">
                        <Image
                          src={thumbSrc}
                          alt={post.mainImage?.alt || post.title}
                          fill
                          sizes="(max-width: 640px) 112px, 128px"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        {post.category && (
                          <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                            {post.category.title}
                          </span>
                        )}
                        {post.publishedAt && (
                          <time dateTime={post.publishedAt} className="text-[11px] text-slate-500 font-medium">
                            · {formatDateShort(post.publishedAt)}
                          </time>
                        )}
                      </div>
                      <h3 className="font-serif text-[15px] font-bold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">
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
