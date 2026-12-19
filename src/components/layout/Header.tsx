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
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center gap-6 lg:gap-8">
          <Link href="/" className="flex items-center shrink-0">
            <Image
              src="/images/logo-drnews.png"
              alt="Dataradio.id"
              width={140}
              height={62}
              priority
              className="h-9 sm:h-10 w-auto"
            />
          </Link>

          <div className="flex-1 min-w-0">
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

          <MobileMenu categories={categories} />
        </div>
      </header>
    </>
  )
}
