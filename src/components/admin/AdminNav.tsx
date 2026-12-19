'use client'

import Link from 'next/link'
import {usePathname, useRouter} from 'next/navigation'
import {useState} from 'react'

type Role = 'ADMIN' | 'EDITOR' | 'REPORTER'

function roleBadge(role: Role) {
  if (role === 'ADMIN') return {label: 'Admin', cls: 'bg-brand text-white'}
  if (role === 'EDITOR') return {label: 'Redaktur', cls: 'bg-amber-500/20 text-amber-300 border border-amber-400/30'}
  return {label: 'Wartawan', cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'}
}

export default function AdminNav({
  userName,
  userRole = 'ADMIN',
}: {
  userName: string
  userRole?: Role
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await fetch('/api/auth/logout', {method: 'POST'})
    router.push('/admin/login')
    router.refresh()
  }

  const canManage = userRole === 'ADMIN' || userRole === 'EDITOR'
  const badge = roleBadge(userRole)

  const navItems = [
    {href: '/admin', label: 'Artikel'},
    {href: '/admin/artikel/baru', label: '+ Tulis Berita'},
    ...(canManage ? [{href: '/admin/taksonomi', label: 'Kategori & Breaking'}] : []),
    ...(canManage
      ? [{href: '/admin/redaksi', label: userRole === 'ADMIN' ? 'Tim & Akun' : 'Tim Penulis'}]
      : []),
    {href: '/admin/akun', label: 'Akun Saya'},
  ]

  return (
    <header className="bg-ink text-white border-b-2 border-brand sticky top-0 z-40 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link href="/admin" className="font-serif font-black tracking-tight text-lg flex items-center gap-2">
            <span>DR NEWS</span>
            <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-sm ${badge.cls}`}>
              {badge.label}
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
