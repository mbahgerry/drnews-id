'use client'

import {useState} from 'react'

export default function ArticleSummaryBox({slug}: {slug: string}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [points, setPoints] = useState<string[] | null>(null)
  const [source, setSource] = useState<'ai' | 'extractive' | null>(null)
  const [error, setError] = useState('')

  async function handleToggle() {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    if (points) return

    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/articles/${encodeURIComponent(slug)}/summary`, {
        method: 'POST',
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal memuat ringkasan.')
        return
      }
      setPoints(Array.isArray(data.points) ? data.points : [])
      setSource(data.source === 'ai' ? 'ai' : 'extractive')
    } catch {
      setError('Gagal menghubungi server untuk ringkasan.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mb-6 rounded-xl border border-brand/20 bg-brand/[0.04] overflow-hidden">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-brand/[0.07] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-brand text-white text-xs font-black shrink-0">
            3
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-ink truncate">
            Intinya: Ringkasan 3 Poin
          </span>
          {source === 'ai' && (
            <span className="text-[10px] font-bold uppercase tracking-wider bg-brand/15 text-brand px-1.5 py-0.5 rounded-sm shrink-0">
              AI
            </span>
          )}
        </div>
        <span className="text-xs font-bold text-brand shrink-0">
          {open ? 'Tutup ▲' : 'Lihat ▼'}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-brand/15">
          {loading ? (
            <p className="text-xs text-slate-500 py-2">Menyusun 3 poin inti berita...</p>
          ) : error ? (
            <p className="text-xs text-red-600 py-2">{error}</p>
          ) : points && points.length > 0 ? (
            <ul className="space-y-2 pt-2">
              {points.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 py-2">Ringkasan belum tersedia untuk artikel ini.</p>
          )}
        </div>
      )}
    </div>
  )
}
