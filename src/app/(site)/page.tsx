import {client} from '@/lib/sanity'
import {HOMEPAGE_QUERY} from '@/lib/queries'
import HeroSection from '@/components/sections/HeroSection'
import TrendingStrip from '@/components/sections/TrendingStrip'
import CategoryColumn from '@/components/sections/CategoryColumn'
import TrendingInsights from '@/components/sections/TrendingInsights'
import PopularSidebar from '@/components/sections/PopularSidebar'
import Newsletter from '@/components/sections/Newsletter'
import type {ArticleCard, CategoryGroup} from '@/types'

type HomepageData = {
  headline: ArticleCard | null
  categories: CategoryGroup[]
  breakingNews: {items: {text: string; link?: string}[]} | null
}

export const revalidate = 60

export default async function HomePage() {
  const data: HomepageData = await client.fetch(HOMEPAGE_QUERY)
  const {headline, categories} = data

  return (
    <>
      {/* Hero + TrendingStrip SENGAJA di luar wrapper max-w-6xl -- keduanya full-bleed
          (lebar penuh layar) supaya section gelapnya menyatu dari tepi ke tepi,
          konsisten dengan gaya id.mashable.com. Sisanya tetap di kolom konten normal. */}
      <HeroSection headline={headline} />
      <TrendingStrip />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <TrendingInsights />

        {/* Layout 2 kolom: konten kategori di kiri (lebih lebar), widget "Populer"
            nempel sticky di kanan -- meniru pola sidebar ala id.mashable.com */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-10">
            {categories
              .filter((cat) => cat.posts.length > 0)
              .map((cat) => (
                <CategoryColumn key={cat.slug} category={cat} />
              ))}
          </div>
          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-8">
              <PopularSidebar />
            </div>
          </aside>
        </div>

        <Newsletter />
      </main>
    </>
  )
}
