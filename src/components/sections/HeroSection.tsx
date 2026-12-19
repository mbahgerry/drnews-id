import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import type {ArticleCard as ArticleCardType} from '@/types'

// Hero bergaya Hybrid Modern Newsroom: 1 berita utama (kiri) + daftar 4 berita
// terbaru (kanan) dalam satu layar desktop. Foto utama bersih tanpa overlay teks
// agar tetap tajam, terbaca di mobile, dan ramah Core Web Vitals (LCP/CLS).
export default function HeroSection({
  headline,
  topStories = [],
}: {
  headline: ArticleCardType | null
  topStories?: ArticleCardType[]
}) {
  if (!headline && topStories.length === 0) return null

  const mainStory = headline || topStories[0]
  const sideStories = topStories.filter((p) => p._id !== mainStory._id).slice(0, 5)
  const mainSrc = imageUrl(mainStory.mainImage, 1200, 750)

  return (
    <section className="max-w-6xl mx-auto px-4 pt-0 sm:pt-7 pb-7 sm:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
        {/* Berita Utama (Kiri) — foto full-bleed di mobile ala aplikasi berita modern */}
        <article className="lg:col-span-7 group">
          <Link href={`/artikel/${mainStory.slug}`} className="block">
            <div className="relative -mx-4 sm:mx-0 aspect-[16/10] sm:rounded-xl overflow-hidden bg-slate-100 sm:ring-1 sm:ring-black/5">
              {mainSrc && (
                <Image
                  src={mainSrc}
                  alt={mainStory.mainImage?.alt || mainStory.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  priority
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              )}
            </div>

            <div className="pt-3.5 sm:pt-5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-2">
                {mainStory.category && (
                  <span className="inline-block bg-brand text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-sm">
                    {mainStory.category.title}
                  </span>
                )}
                {mainStory.publishedAt && (
                  <time
                    dateTime={mainStory.publishedAt}
                    className="text-xs font-medium text-slate-500"
                  >
                    {formatDateShort(mainStory.publishedAt)}
                  </time>
                )}
                {mainStory.author?.name && (
                  <span className="text-xs text-slate-500">
                    · Oleh <span className="font-semibold text-slate-700">{mainStory.author.name}</span>
                  </span>
                )}
              </div>

              <h1 className="font-serif text-[22px] sm:text-3xl lg:text-[34px] font-black leading-[1.2] lg:leading-[1.15] tracking-[-0.02em] text-ink group-hover:text-brand transition-colors">
                {mainStory.title}
              </h1>

              {mainStory.excerpt && (
                <p className="mt-2 sm:mt-3 text-slate-600 text-[13.5px] sm:text-[15px] leading-relaxed line-clamp-2 sm:line-clamp-3">
                  {mainStory.excerpt}
                </p>
              )}
            </div>
          </Link>
        </article>

        {/* Berita Terbaru (Kanan) */}
        {sideStories.length > 0 && (
          <div className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-7">
            <div className="flex items-center justify-between pb-2.5 mb-3.5 border-b-2 border-ink">
              <div className="flex items-center gap-2">
                <span className="inline-block w-1.5 h-4 bg-brand rounded-xs" aria-hidden="true" />
                <h2 className="font-serif text-base font-black uppercase tracking-wide text-ink">
                  Berita Terbaru
                </h2>
              </div>
              <Link
                href="/artikel"
                className="text-xs font-bold uppercase tracking-wide text-brand hover:underline py-2 -my-2 pl-2"
              >
                Lihat Semua →
              </Link>
            </div>

            <div className="flex flex-col divide-y divide-slate-200/80">
              {sideStories.map((story) => {
                const thumbSrc = imageUrl(story.mainImage, 320, 200)
                return (
                  <article key={story._id} className="py-3.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/artikel/${story.slug}`}
                      className="group flex gap-3.5 items-start"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          {story.category && (
                            <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                              {story.category.title}
                            </span>
                          )}
                          {story.publishedAt && (
                            <time
                              dateTime={story.publishedAt}
                              className="text-[11px] text-slate-500"
                            >
                              · {formatDateShort(story.publishedAt)}
                            </time>
                          )}
                        </div>
                        <h3 className="font-serif text-[14.5px] font-bold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">
                          {story.title}
                        </h3>
                      </div>

                      {thumbSrc && (
                        <div className="relative w-24 sm:w-[104px] aspect-[16/10] shrink-0 rounded-lg overflow-hidden bg-slate-100 ring-1 ring-black/5">
                          <Image
                            src={thumbSrc}
                            alt={story.mainImage?.alt || story.title}
                            fill
                            sizes="104px"
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      )}
                    </Link>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
