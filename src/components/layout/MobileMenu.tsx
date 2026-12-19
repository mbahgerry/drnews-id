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
        className="p-2"
      >
        <div className="w-6 h-0.5 bg-black mb-1.5" />
        <div className="w-6 h-0.5 bg-black mb-1.5" />
        <div className="w-6 h-0.5 bg-black" />
      </button>

      {open && (
        <nav
          id="mobile-menu"
          className="absolute left-0 right-0 top-full max-h-[75vh] overflow-y-auto bg-white border-b border-gray-200 px-4 py-4 flex flex-col gap-3 z-50 shadow-md"
        >
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/kategori/${cat.slug}`}
              onClick={() => setOpen(false)}
              className="text-sm font-semibold uppercase tracking-wide"
            >
              {cat.title}
            </Link>
          ))}
          <Link
            href="/cari"
            onClick={() => setOpen(false)}
            className="text-sm font-semibold uppercase tracking-wide text-brand pt-2 border-t border-gray-100"
          >
            Cari
          </Link>
        </nav>
      )}
    </div>
  )
}
