import Link from 'next/link'
import Image from 'next/image'
import {client} from '@/lib/sanity'
import {CATEGORIES_QUERY, BREAKING_NEWS_QUERY} from '@/lib/queries'
import Navbar from './Navbar'
import MobileMenu from './MobileMenu'
import BreakingNews from './BreakingNews'

type Category = {title: string; slug: string}

// Server Component async, fetch kategori + breaking news langsung -- berjalan di setiap
// halaman karena dipasang di layout route group (site).
//
// Breaking news pakai query khusus (BREAKING_NEWS_QUERY), BUKAN HOMEPAGE_QUERY.
// Sebelumnya Header menarik seluruh data homepage (headline + semua kategori beserta
// artikelnya) di setiap halaman hanya untuk mengambil beberapa baris teks ticker.
export default async function Header() {
  const [categories, breakingNews] = await Promise.all([
    client.fetch<Category[]>(CATEGORIES_QUERY),
    client.fetch<{items?: {_key?: string; text: string; link?: string}[]} | null>(BREAKING_NEWS_QUERY),
  ])

  return (
    <>
      <BreakingNews items={breakingNews?.items || []} />
      <header className="border-b border-gray-200 sticky top-0 z-40 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-8">
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src="/images/logo-drnews.png"
              alt="Dataradio.id"
              width={140}
              height={62}
              priority
              className="h-10 w-auto"
            />
          </Link>

          <div className="flex-1">
            <Navbar categories={categories} />
          </div>

          <Link
            href="/cari"
            className="hidden md:flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-brand shrink-0"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Cari
          </Link>

          <MobileMenu categories={categories} />
        </div>
      </header>
    </>
  )
}
