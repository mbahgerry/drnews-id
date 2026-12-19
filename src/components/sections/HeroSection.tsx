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
  const sideStories = topStories.filter((p) => p._id !== mainStory._id).slice(0, 4)
  const mainSrc = imageUrl(mainStory.mainImage, 1200, 750)

  return (
    <section className="max-w-6xl mx-auto px-4 pt-6 pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Berita Utama (Kiri) */}
        <article className="lg:col-span-7 group">
          <Link href={`/artikel/${mainStory.slug}`} className="block">
            <div className="relative w-full aspect-[16/10] overflow-hidden bg-gray-100">
              {mainSrc && (
                <Image
                  src={mainSrc}
                  alt={mainStory.mainImage?.alt || mainStory.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  priority
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
            </div>

            <div className="pt-4">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                {mainStory.category && (
                  <span className="inline-block bg-brand text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-1">
                    {mainStory.category.title}
                  </span>
                )}
                {mainStory.publishedAt && (
                  <time
                    dateTime={mainStory.publishedAt}
                    className="text-xs font-medium text-gray-500"
                  >
                    {formatDateShort(mainStory.publishedAt)}
                  </time>
                )}
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-black leading-[1.1] tracking-tight text-ink group-hover:text-brand transition-colors">
                {mainStory.title}
              </h1>

              {mainStory.excerpt && (
                <p className="mt-3 text-gray-600 text-sm sm:text-base leading-relaxed line-clamp-2">
                  {mainStory.excerpt}
                </p>
              )}

              {mainStory.author?.name && (
                <p className="mt-3 text-xs font-semibold text-gray-500">
                  Oleh <span className="text-gray-800">{mainStory.author.name}</span>
                </p>
              )}
            </div>
          </Link>
        </article>

        {/* Berita Terbaru / Sorotan (Kanan) */}
        {sideStories.length > 0 && (
          <div className="lg:col-span-5 lg:border-l lg:border-gray-200 lg:pl-8">
            <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-ink">
              <h2 className="font-serif text-lg font-black uppercase tracking-tight text-ink">
                Berita Terbaru
              </h2>
              <Link
                href="/artikel"
                className="text-xs font-bold uppercase tracking-wide text-brand hover:underline"
              >
                Lihat Semua →
              </Link>
            </div>

            <div className="flex flex-col divide-y divide-gray-200">
              {sideStories.map((story) => {
                const thumbSrc = imageUrl(story.mainImage, 320, 200)
                return (
                  <article key={story._id} className="py-4 first:pt-0 last:pb-0">
                    <Link
                      href={`/artikel/${story.slug}`}
                      className="group flex gap-4 items-start"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {story.category && (
                            <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                              {story.category.title}
                            </span>
                          )}
                          {story.publishedAt && (
                            <time
                              dateTime={story.publishedAt}
                              className="text-[11px] text-gray-500"
                            >
                              · {formatDateShort(story.publishedAt)}
                            </time>
                          )}
                        </div>
                        <h3 className="font-serif text-[15px] font-bold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">
                          {story.title}
                        </h3>
                      </div>

                      {thumbSrc && (
                        <div className="relative w-24 sm:w-28 aspect-[16/10] shrink-0 overflow-hidden bg-gray-100">
                          <Image
                            src={thumbSrc}
                            alt={story.mainImage?.alt || story.title}
                            fill
                            sizes="112px"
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
