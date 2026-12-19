'use client'

import {useEffect, useRef, useState} from 'react'
import Link from 'next/link'

type Category = {title: string; slug: string}

const MAX_PRIMARY_LINKS = 7

// Navigasi kategori versi desktop: menampilkan kategori utama secara langsung,
// dan menampung sisanya ke dropdown "Lainnya" agar header tidak meluber saat
// kategori banyak (misalnya setelah migrasi dari WordPress).
export default function Navbar({categories}: {categories: Category[]}) {
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const primary = categories.slice(0, MAX_PRIMARY_LINKS)
  const overflow = categories.slice(MAX_PRIMARY_LINKS)

  useEffect(() => {
    if (!open) return

    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <nav className="hidden md:flex items-center gap-5 lg:gap-6 min-w-0">
      {primary.map((cat) => (
        <Link
          key={cat.slug}
          href={`/kategori/${cat.slug}`}
          className="text-sm font-semibold uppercase tracking-wide whitespace-nowrap text-gray-800 hover:text-brand transition-colors"
        >
          {cat.title}
        </Link>
      ))}

      {overflow.length > 0 && (
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-haspopup="true"
            className="flex items-center gap-1 text-sm font-semibold uppercase tracking-wide whitespace-nowrap text-gray-700 hover:text-brand transition-colors cursor-pointer"
          >
            Lainnya
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className={`transition-transform ${open ? 'rotate-180' : ''}`}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {open && (
            <div className="absolute left-0 top-full mt-3 w-72 max-h-80 overflow-y-auto rounded-md border border-gray-200 bg-white p-2 shadow-lg z-50 grid grid-cols-2 gap-1">
              {overflow.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/kategori/${cat.slug}`}
                  onClick={() => setOpen(false)}
                  className="rounded px-2.5 py-2 text-xs font-semibold uppercase tracking-wide text-gray-700 hover:bg-gray-100 hover:text-brand truncate"
                  title={cat.title}
                >
                  {cat.title}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
