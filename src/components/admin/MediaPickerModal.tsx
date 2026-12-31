'use client'

import {useCallback, useEffect, useState} from 'react'

type PickerItem = {
  id: string
  filename: string
  url: string
  originalName: string
  alt: string
  caption: string
  sizeBytes: number
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function MediaPickerModal({
  open,
  onClose,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  onSelect: (media: {url: string; alt: string; caption: string}) => void
}) {
  const [items, setItems] = useState<PickerItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const loadItems = useCallback(async (targetPage: number, targetQuery: string) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      params.set('page', String(targetPage))
      if (targetQuery.trim()) params.set('q', targetQuery.trim())
      const res = await fetch(`/api/admin/media?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal memuat Media Library.')
        return
      }
      setItems(data.items || [])
      setPage(data.page || 1)
      setTotalPages(data.totalPages || 1)
    } catch {
      setError('Gagal menghubungi server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    void loadItems(page, query)
  }, [open, page, query, loadItems])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-black text-ink">
              Pilih dari Media Library
            </h3>
            <p className="text-xs text-slate-500">
              Klik gambar untuk langsung dipakai beserta keterangan gambarnya.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Tutup
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            setPage(1)
            setQuery(searchInput.trim())
          }}
          className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50 flex items-center gap-2"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama file, alt text, atau caption..."
            className="flex-1 min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs sm:text-sm focus:outline-none focus:border-brand"
          />
          <button
            type="submit"
            className="min-h-9 px-4 rounded-lg bg-ink hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Cari
          </button>
        </form>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 mb-3">
              {error}
            </div>
          )}
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Memuat gambar...</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Tidak ada gambar yang ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect({
                      url: item.url,
                      alt: item.alt,
                      caption: item.caption,
                    })
                    onClose()
                  }}
                  className="group text-left bg-white border border-slate-200 hover:border-brand rounded-xl overflow-hidden transition-colors cursor-pointer flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.alt || item.originalName || item.filename}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-2.5 flex-1 flex flex-col gap-0.5 w-full">
                    <p className="text-[11px] font-bold text-ink truncate">
                      {item.originalName || item.filename}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {item.caption || item.alt || formatBytes(item.sizeBytes)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-center gap-2 bg-slate-50">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-8 px-3 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              ← Prev
            </button>
            <span className="text-xs text-slate-600 font-medium px-2">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-8 px-3 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
