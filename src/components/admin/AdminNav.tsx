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
  ]

  return (
    <header className="bg-ink text-white border-b border-white/10 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="font-serif font-black tracking-tight text-lg">
            DR NEWS <span className="text-brand-light text-xs font-bold uppercase ml-1">Admin</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            {navItems.map((item) => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? 'text-white underline underline-offset-8 decoration-brand-light decoration-2'
                      : 'text-gray-300 hover:text-white transition-colors'
                  }
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-gray-300 hover:text-white">
            Lihat Situs ↗
          </Link>
          <span className="text-gray-400 hidden sm:inline">{userName}</span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {loggingOut ? 'Keluar...' : 'Keluar'}
          </button>
        </div>
      </div>
    </header>
  )
}
