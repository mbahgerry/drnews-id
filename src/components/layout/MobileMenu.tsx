'use client'

import {useState} from 'react'
import Link from 'next/link'

type Category = {title: string; slug: string}

// Client Component -- butuh useState untuk toggle buka/tutup menu hamburger,
// tidak bisa dilakukan di Server Component (Header.tsx tetap Server Component,
// cuma bagian interaktif ini yang "pecah" jadi Client Component terpisah).
export default function MobileMenu({categories}: {categories: Category[]}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="w-11 h-11 inline-flex flex-col items-center justify-center rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
      >
        <div className={`w-5 h-0.5 bg-ink transition-transform ${open ? 'rotate-45 translate-y-1' : 'mb-1.5'}`} />
        <div className={`w-5 h-0.5 bg-ink transition-opacity ${open ? 'opacity-0' : 'mb-1.5'}`} />
        <div className={`w-5 h-0.5 bg-ink transition-transform ${open ? '-rotate-45 -translate-y-1' : ''}`} />
      </button>

      {open && (
        <nav
          id="mobile-menu"
          className="absolute left-0 right-0 top-full max-h-[75vh] overflow-y-auto bg-white border-b border-slate-200 px-4 py-4 z-50 shadow-xl"
        >
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
            Semua Rubrik
          </p>
          <div className="grid grid-cols-2 gap-1.5 mb-4">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/kategori/${cat.slug}`}
                onClick={() => setOpen(false)}
                className="min-h-10 px-3 py-2 rounded-lg bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-800 hover:bg-brand hover:text-white flex items-center transition-colors truncate"
              >
                {cat.title}
              </Link>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-200">
            <Link
              href="/cari"
              onClick={() => setOpen(false)}
              className="min-h-10 rounded-lg bg-brand text-white text-xs font-bold uppercase tracking-wide flex items-center justify-center"
            >
              Cari Berita
            </Link>
            <Link
              href="/artikel"
              onClick={() => setOpen(false)}
              className="min-h-10 rounded-lg border border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wide flex items-center justify-center"
            >
              Indeks Artikel
            </Link>
          </div>
        </nav>
      )}
    </div>
  )
}
