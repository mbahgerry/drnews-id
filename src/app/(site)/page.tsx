import {client} from '@/lib/sanity'
import {HOMEPAGE_QUERY} from '@/lib/queries'
import HeroSection from '@/components/sections/HeroSection'
import TrendingStrip from '@/components/sections/TrendingStrip'
import LocalSpotlight from '@/components/sections/LocalSpotlight'
import CategoryColumn from '@/components/sections/CategoryColumn'
import TrendingInsights from '@/components/sections/TrendingInsights'
import PopularSidebar from '@/components/sections/PopularSidebar'
import Newsletter from '@/components/sections/Newsletter'
import type {ArticleCard, CategoryGroup} from '@/types'

type HomepageData = {
  headline: ArticleCard | null
  latestPosts: ArticleCard[]
  categories: CategoryGroup[]
}

export const revalidate = 60

// Slug kategori lokal utama (mayoritas berita Kota Depok ada di "daerah").
const LOCAL_CATEGORY_SLUG = 'daerah'
// Urutan prioritas rubrik di grid utama supaya Nasional & Dunia selalu di baris atas.
const PRIORITY_ORDER = ['nasional', 'dunia', 'berita', 'ekonomi', 'otomotif', 'tren']

export default async function HomePage() {
  const data: HomepageData = await client.fetch(HOMEPAGE_QUERY)
  const {headline, latestPosts = []} = data

  const mainHeadlineId = headline?._id || latestPosts[0]?._id

  // Buang hanya satu artikel headline yang sedang tampil agar tidak duplikat di
  // kolom rubrik, tapi artikel lokal Depok tetap terisi penuh di LocalSpotlight.
  const categories = data.categories
    .map((cat) => ({
      ...cat,
      posts: (cat.posts || []).filter((p) => p._id !== mainHeadlineId).slice(0, 6),
    }))
    .filter((cat) => cat.posts.length > 0)

  const localCategory = categories.find((cat) => cat.slug === LOCAL_CATEGORY_SLUG)
  const otherCategories = categories
    .filter((cat) => cat.slug !== LOCAL_CATEGORY_SLUG)
    .sort((a, b) => {
      const ia = PRIORITY_ORDER.indexOf(a.slug)
      const ib = PRIORITY_ORDER.indexOf(b.slug)
      if (ia === -1 && ib === -1) return a.title.localeCompare(b.title)
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    })

  return (
    <>
      <HeroSection headline={headline} topStories={latestPosts} />
      <TrendingStrip />

      <main className="max-w-6xl mx-auto px-4 py-10">
        {localCategory && <LocalSpotlight category={localCategory} />}

        <TrendingInsights />

        {/* Layout 2 kolom: rubrik Nasional, Dunia, & lainnya di kiri, sidebar Populer sticky di kanan */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-10">
            {otherCategories.map((cat) => (
              <CategoryColumn key={cat.slug} category={cat} />
            ))}
          </div>
          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-24">
              <PopularSidebar />
            </div>
          </aside>
        </div>

        <Newsletter />
      </main>
    </>
  )
}
