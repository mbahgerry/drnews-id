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
}

export const revalidate = 60

export default async function HomePage() {
  const data: HomepageData = await client.fetch(HOMEPAGE_QUERY)
  const {headline} = data

  // Artikel yang sedang tampil sebagai headline dibuang dari kolom kategori supaya
  // tidak muncul dua kali di halaman yang sama. CATATAN: yang dibuang HANYA satu
  // artikel headline yang benar-benar sedang tampil -- bukan semua artikel yang
  // toggle `isHeadline`-nya aktif (versi sebelumnya membuang semuanya, sehingga
  // artikel lama yang pernah dijadikan headline ikut hilang dari homepage).
  const categories = data.categories
    .map((cat) => ({
      ...cat,
      posts: (cat.posts || []).filter((p) => p._id !== headline?._id).slice(0, 6),
    }))
    .filter((cat) => cat.posts.length > 0)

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
            {categories.map((cat) => (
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
