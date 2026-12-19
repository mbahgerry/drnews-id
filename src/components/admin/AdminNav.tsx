'use client'

import Link from 'next/link'
import {usePathname, useRouter} from 'next/navigation'
import {useState} from 'react'

export default function AdminNav({userName}: {userName: string}) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await fetch('/api/auth/logout', {method: 'POST'})
    router.push('/admin/login')
    router.refresh()
  }

  const navItems = [
    {href: '/admin', label: 'Artikel'},
    {href: '/admin/artikel/baru', label: '+ Tulis Berita'},
    {href: '/admin/taksonomi', label: 'Kategori & Breaking'},
    {href: '/admin/redaksi', label: 'Penulis & Buletin'},
  ]

  return (
    <header className="bg-ink text-white border-b-2 border-brand sticky top-0 z-40 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="font-serif font-black tracking-tight text-lg flex items-center gap-2">
            <span>DR NEWS</span>
            <span className="bg-brand text-white text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-sm">
              Redaksi
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-1 sm:gap-2 text-xs sm:text-sm font-semibold">
            {navItems.map((item) => {
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? 'bg-white/15 text-white px-3 py-1.5 rounded-md'
                      : 'text-slate-300 hover:text-white hover:bg-white/10 px-3 py-1.5 rounded-md transition-colors'
                  }
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm">
          <Link
            href="/"
            target="_blank"
            className="text-slate-300 hover:text-white font-medium transition-colors"
          >
            Lihat Situs ↗
          </Link>
          <span className="text-slate-400 hidden md:inline border-l border-white/15 pl-3">
            {userName}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loggingOut ? 'Keluar...' : 'Keluar'}
          </button>
        </div>
      </div>
    </header>
  )
}
