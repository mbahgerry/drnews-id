import Link from 'next/link'
import Image from 'next/image'
import {getCategories, getBreakingNews} from '@/lib/db-queries'
import Navbar from './Navbar'
import MobileMenu from './MobileMenu'
import BreakingNews from './BreakingNews'

export default async function Header() {
  const [categories, breakingItems] = await Promise.all([
    getCategories().catch(() => []),
    getBreakingNews().catch(() => []),
  ])

  return (
    <>
      <BreakingNews items={breakingItems} />
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_2px_rgba(11,18,32,0.04)]">
        <div className="max-w-6xl mx-auto px-4 py-2.5 md:py-3.5 flex items-center justify-between gap-3 md:gap-6 lg:gap-8">
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src="/images/logo-drnews.png"
              alt="Dataradio.id"
              width={376}
              height={127}
              priority
              className="h-8 sm:h-9 w-auto"
            />
          </Link>

          <div className="hidden md:block flex-1 min-w-0">
            <Navbar categories={categories} />
          </div>

          <Link
            href="/cari"
            className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-white border border-slate-200 hover:border-brand/40 hover:text-brand px-3.5 py-1.5 rounded-full transition-colors shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            Cari
          </Link>

          {/* Aksi kanan khusus mobile: tombol Cari (44x44) + menu hamburger (44x44) */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <Link
              href="/cari"
              aria-label="Cari berita"
              className="w-11 h-11 inline-flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 hover:text-brand transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </Link>
            <MobileMenu categories={categories} />
          </div>
        </div>

        {/* Pita kategori cepat swipeable horizontal khusus mobile agar pindah rubrik cukup 1 sentuhan */}
        {categories.length > 0 && (
          <nav
            aria-label="Navigasi rubrik cepat"
            className="md:hidden border-t border-slate-100 bg-white/95"
          >
            <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link
                href="/"
                className="inline-flex items-center h-8 px-3 rounded-full text-xs font-bold uppercase tracking-wide text-brand bg-brand/10 shrink-0"
              >
                Beranda
              </Link>
              {categories.slice(0, 12).map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/kategori/${cat.slug}`}
                  className="inline-flex items-center h-8 px-3 rounded-full text-xs font-semibold uppercase tracking-wide text-slate-700 bg-slate-100/90 active:bg-brand active:text-white shrink-0 transition-colors"
                >
                  {cat.title}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>
    </>
  )
}
