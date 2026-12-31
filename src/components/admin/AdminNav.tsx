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
  const [menuOpen, setMenuOpen] = useState(false)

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
    {href: '/admin/media', label: 'Media'},
    ...(canManage ? [{href: '/admin/komentar', label: 'Komentar'}] : []),
    ...(canManage ? [{href: '/admin/taksonomi', label: 'Kategori & Breaking'}] : []),
    ...(canManage
      ? [{href: '/admin/redaksi', label: userRole === 'ADMIN' ? 'Tim & Akun' : 'Tim Penulis'}]
      : []),
    {href: '/admin/akun', label: 'Akun Saya'},
  ]

  return (
    <header className="bg-ink text-white border-b-2 border-brand sticky top-0 z-40 shadow-sm">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-5 min-w-0">
          <Link href="/admin" className="font-serif font-black tracking-tight text-base sm:text-lg flex items-center gap-2 shrink-0">
            <span>DR NEWS</span>
            <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-sm ${badge.cls}`}>
              {badge.label}
            </span>
          </Link>

          {/* Navigasi Desktop */}
          <nav className="hidden lg:flex items-center gap-1.5 text-sm font-semibold">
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

        {/* Aksi Desktop */}
        <div className="hidden lg:flex items-center gap-3 text-sm shrink-0">
          <Link
            href="/"
            target="_blank"
            className="text-slate-300 hover:text-white font-medium transition-colors"
          >
            Lihat Situs ↗
          </Link>
          <span className="text-slate-400 border-l border-white/15 pl-3">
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

        {/* Aksi Mobile: tombol cepat + Tulis & tombol drawer 44x44 */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          {!pathname.startsWith('/admin/artikel/baru') && (
            <Link
              href="/admin/artikel/baru"
              className="inline-flex items-center h-9 px-3 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-bold"
            >
              + Tulis
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Tutup menu admin' : 'Buka menu admin'}
            aria-expanded={menuOpen}
            className="w-11 h-11 inline-flex flex-col items-center justify-center rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <span className={`w-5 h-0.5 bg-white transition-transform ${menuOpen ? 'rotate-45 translate-y-1' : 'mb-1.5'}`} />
            <span className={`w-5 h-0.5 bg-white transition-opacity ${menuOpen ? 'opacity-0' : 'mb-1.5'}`} />
            <span className={`w-5 h-0.5 bg-white transition-transform ${menuOpen ? '-rotate-45 -translate-y-1' : ''}`} />
          </button>
        </div>
      </div>

      {/* Drawer Navigasi Mobile */}
      {menuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-ink px-4 py-4 space-y-3 shadow-xl">
          <nav className="grid grid-cols-1 gap-1.5">
            {navItems.map((item) => {
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={
                    active
                      ? 'min-h-11 px-3.5 rounded-lg bg-brand text-white text-sm font-bold flex items-center'
                      : 'min-h-11 px-3.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-sm font-semibold flex items-center'
                  }
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{userName}</p>
              <Link
                href="/"
                target="_blank"
                onClick={() => setMenuOpen(false)}
                className="inline-block text-xs text-brand-light hover:underline py-1"
              >
                Lihat Situs Dataradio.id ↗
              </Link>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="min-h-10 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {loggingOut ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
