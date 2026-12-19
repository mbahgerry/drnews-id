import Link from 'next/link'
import Image from 'next/image'
import {getHomepageData, getCategories} from '@/lib/db-queries'
import {imageUrl} from '@/lib/sanity'
import {formatDateShort} from '@/lib/utils'
import HeroSection from '@/components/sections/HeroSection'
import TrendingStrip from '@/components/sections/TrendingStrip'
import LocalSpotlight from '@/components/sections/LocalSpotlight'
import CategoryColumn from '@/components/sections/CategoryColumn'
import TrendingInsights from '@/components/sections/TrendingInsights'
import PopularSidebar from '@/components/sections/PopularSidebar'
import Newsletter from '@/components/sections/Newsletter'
import type {ArticleCard} from '@/types'

export const dynamic = 'force-dynamic'

// Rubrik yang memuat berita lokal Kota Depok (baik skema awal maupun hasil migrasi WordPress).
const LOCAL_CATEGORY_SLUGS = new Set([
  'daerah',
  'pemerintahan',
  'parlementer',
  'peristiwa',
  'komunitas',
  'pendidikan',
])

// Urutan prioritas rubrik di grid 2 kolom agar rubrik utama tampil paling depan.
const PRIORITY_ORDER = [
  'pemerintahan',
  'parlementer',
  'nasional',
  'berita',
  'pendidikan',
  'peristiwa',
  'dunia',
  'ekonomi',
  'otomotif',
  'tren',
]

export default async function HomePage() {
  const [data, activeCategories] = await Promise.all([
    getHomepageData(),
    getCategories().catch(() => []),
  ])
  const {headline, latestPosts = []} = data

  const mainStory = headline || latestPosts[0] || null
  const heroSideStories = mainStory
    ? latestPosts.filter((p) => p._id !== mainStory._id).slice(0, 5)
    : []

  // Catat artikel yang sudah muncul di Hero agar seksi di bawahnya tidak mengulang judul yang sama.
  const shownIds = new Set<string>()
  if (mainStory) shownIds.add(mainStory._id)
  for (const story of heroSideStories) shownIds.add(story._id)

  // Sorotan Pilihan (4 kartu bergambar di bawah Hero) — ambil artikel terbaru yang belum tampil di Hero.
  const highlightPosts = latestPosts.filter((p) => !shownIds.has(p._id)).slice(0, 4)
  for (const post of highlightPosts) shownIds.add(post._id)

  // Fokus Lokal Kota Depok: kumpulkan berita lokal yang belum muncul di Hero/Sorotan.
  const localPoolFresh: ArticleCard[] = []
  const localPoolFallback: ArticleCard[] = []
  const seenLocal = new Set<string>()

  for (const post of latestPosts) {
    if (seenLocal.has(post._id)) continue
    const catSlug = post.category?.slug || ''
    if (!LOCAL_CATEGORY_SLUGS.has(catSlug)) continue
    seenLocal.add(post._id)
    if (!shownIds.has(post._id)) localPoolFresh.push(post)
    else if (post._id !== mainStory?._id) localPoolFallback.push(post)
  }

  const localPosts = [...localPoolFresh, ...localPoolFallback].slice(0, 5)
  for (const post of localPosts) shownIds.add(post._id)

  const hasDaerahCategory = data.categories.some((c) => c.slug === 'daerah' && c.posts.length > 0)
  const localMoreHref = hasDaerahCategory
    ? '/kategori/daerah'
    : data.categories.some((c) => c.slug === 'pemerintahan' && c.posts.length > 0)
      ? '/kategori/pemerintahan'
      : '/artikel'

  // Grid Rubrik Pilihan (2x2 seimbang): hanya pilih rubrik yang punya minimal 2 artikel
  // agar tidak ada kolom 1 artikel yang menyisakan ruang kosong panjang di sebelahnya.
  const featuredCategories = data.categories
    .map((cat) => {
      const fresh = (cat.posts || []).filter((p) => !shownIds.has(p._id))
      const fallback = (cat.posts || []).filter(
        (p) => p._id !== mainStory?._id && !fresh.some((f) => f._id === p._id),
      )
      return {
        ...cat,
        posts: [...fresh, ...fallback].slice(0, 4),
      }
    })
    .filter((cat) => cat.posts.length >= 2)
    .sort((a, b) => {
      const ia = PRIORITY_ORDER.indexOf(a.slug)
      const ib = PRIORITY_ORDER.indexOf(b.slug)
      if (ia !== -1 || ib !== -1) {
        if (ia === -1) return 1
        if (ib === -1) return -1
        return ia - ib
      }
      return b.posts.length - a.posts.length || a.title.localeCompare(b.title)
    })
    .slice(0, 4)

  const featuredIds = new Set(featuredCategories.flatMap((c) => c.posts.map((p) => p._id)))

  // Kabar Lainnya: artikel terbaru yang belum muncul di Hero, Sorotan, Fokus Lokal, maupun Grid Rubrik
  // (termasuk artikel dari kategori berjumlah 1 artikel seperti Olahraga, Politik, Health, dll).
  const remainingPosts = latestPosts
    .filter((p) => !shownIds.has(p._id) && !featuredIds.has(p._id))
    .slice(0, 6)

  return (
    <>
      <HeroSection headline={mainStory} topStories={latestPosts} />
      <TrendingStrip posts={highlightPosts} excludeIds={Array.from(shownIds)} />

      <main className="max-w-6xl mx-auto px-4 py-7 sm:py-10">
        {localPosts.length > 0 && (
          <LocalSpotlight
            category={{
              title: 'Kota Depok & Sekitarnya',
              slug: 'daerah',
              posts: localPosts,
            }}
            href={localMoreHref}
          />
        )}

        <TrendingInsights />

        {/* Layout 2 kolom editorial: Rubrik & Kabar Lainnya di kiri (8 kol), Sidebar Populer sticky di kanan (4 kol) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-12">
          <div className="lg:col-span-8 space-y-12">
            {featuredCategories.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
                {featuredCategories.map((cat) => (
                  <CategoryColumn key={cat.slug} category={cat} />
                ))}
              </div>
            )}

            {remainingPosts.length > 0 && (
              <section>
                <div className="flex items-center justify-between pb-2.5 mb-5 border-b-2 border-ink">
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-1.5 h-4 bg-brand rounded-xs" aria-hidden="true" />
                    <h2 className="font-serif text-lg font-black uppercase tracking-wide text-ink">
                      Kabar Lainnya
                    </h2>
                  </div>
                  <Link
                    href="/artikel"
                    className="text-xs font-bold uppercase tracking-wide text-brand hover:underline py-2 -my-2 pl-2"
                  >
                    Arsip Lengkap →
                  </Link>
                </div>

                <div className="flex flex-col divide-y divide-slate-200/80">
                  {remainingPosts.map((post) => {
                    const thumbSrc = imageUrl(post.mainImage, 360, 225)
                    return (
                      <article key={post._id} className="py-4 first:pt-0 last:pb-0">
                        <Link href={`/artikel/${post.slug}`} className="group flex gap-4 items-start">
                          {thumbSrc && (
                            <div className="relative w-28 sm:w-40 aspect-[16/10] shrink-0 rounded-lg overflow-hidden bg-slate-100 ring-1 ring-black/5">
                              <Image
                                src={thumbSrc}
                                alt={post.mainImage?.alt || post.title}
                                fill
                                sizes="(max-width: 640px) 112px, 160px"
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
                                <time dateTime={post.publishedAt} className="text-[11px] text-slate-500">
                                  · {formatDateShort(post.publishedAt)}
                                </time>
                              )}
                            </div>
                            <h3 className="font-serif text-base sm:text-[17px] font-bold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-2">
                              {post.title}
                            </h3>
                            {post.excerpt && (
                              <p className="hidden sm:line-clamp-2 mt-1.5 text-xs text-slate-600 leading-relaxed">
                                {post.excerpt}
                              </p>
                            )}
                          </div>
                        </Link>
                      </article>
                    )
                  })}
                </div>
              </section>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <PopularSidebar excludeIds={mainStory ? [mainStory._id] : []} />

            {activeCategories.length > 0 && (
              <div className="rounded-xl border border-slate-200/90 bg-white p-5">
                <div className="flex items-center gap-2 pb-2.5 mb-3.5 border-b border-slate-200">
                  <span className="inline-block w-1.5 h-3.5 bg-brand rounded-xs" aria-hidden="true" />
                  <h2 className="font-serif text-sm font-black uppercase tracking-wider text-ink">
                    Jelajahi Rubrik
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeCategories.slice(0, 14).map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/kategori/${cat.slug}`}
                      className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-brand hover:text-white px-3.5 py-2 rounded-full transition-colors"
                    >
                      {cat.title}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        <Newsletter />
      </main>
    </>
  )
}
