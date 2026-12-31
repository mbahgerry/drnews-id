'use client'

import Link from 'next/link'
import {useCallback, useEffect, useState} from 'react'

type CommentStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

type AdminComment = {
  id: string
  authorName: string
  authorEmail: string | null
  content: string
  status: CommentStatus
  createdAt: string
  article: {id: string; title: string; slug: string}
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function CommentsModerator() {
  const [filter, setFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING')
  const [comments, setComments] = useState<AdminComment[]>([])
  const [counts, setCounts] = useState({pending: 0, approved: 0, rejected: 0})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const loadComments = useCallback(async (status: string) => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/admin/comments?status=${status}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal memuat daftar komentar.')
        return
      }
      setComments(data.comments || [])
      if (data.counts) setCounts(data.counts)
    } catch {
      setError('Gagal menghubungi server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadComments(filter)
  }, [filter, loadComments])

  async function updateStatus(id: string, status: CommentStatus) {
    setBusyId(id)
    setError('')
    try {
      const res = await fetch(`/api/admin/comments/${id}`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({status}),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.message || 'Gagal memperbarui status komentar.')
        return
      }
      await loadComments(filter)
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Hapus komentar ini secara permanen?')) return
    setBusyId(id)
    setError('')
    try {
      const res = await fetch(`/api/admin/comments/${id}`, {method: 'DELETE'})
      if (!res.ok) {
        setError('Gagal menghapus komentar.')
        return
      }
      await loadComments(filter)
    } finally {
      setBusyId(null)
    }
  }

  const tabs: {key: typeof filter; label: string; count?: number}[] = [
    {key: 'PENDING', label: 'Menunggu', count: counts.pending},
    {key: 'APPROVED', label: 'Disetujui', count: counts.approved},
    {key: 'REJECTED', label: 'Ditolak', count: counts.rejected},
    {key: 'ALL', label: 'Semua'},
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`min-h-10 px-4 rounded-lg text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
              filter === tab.key
                ? 'bg-ink text-white border-ink'
                : 'bg-white text-slate-700 border-slate-300 hover:border-brand'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Memuat komentar...
        </div>
      ) : comments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Tidak ada komentar pada kategori ini.
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <article
              key={c.id}
              className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-ink">{c.authorName}</span>
                    {c.authorEmail && (
                      <span className="text-xs text-slate-500">&lt;{c.authorEmail}&gt;</span>
                    )}
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        c.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : c.status === 'REJECTED'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.status === 'APPROVED'
                        ? 'Disetujui'
                        : c.status === 'REJECTED'
                          ? 'Ditolak'
                          : 'Menunggu'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDate(c.createdAt)} · pada{' '}
                    <Link
                      href={`/artikel/${c.article.slug}`}
                      target="_blank"
                      className="font-semibold text-brand hover:underline"
                    >
                      {c.article.title}
                    </Link>
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 border border-slate-100 rounded-lg p-3">
                {c.content}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {c.status !== 'APPROVED' && (
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => updateStatus(c.id, 'APPROVED')}
                    className="min-h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    Setujui &amp; Tampilkan
                  </button>
                )}
                {c.status !== 'REJECTED' && (
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => updateStatus(c.id, 'REJECTED')}
                    className="min-h-9 px-3.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    Tolak
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === c.id}
                  onClick={() => handleDelete(c.id)}
                  className="min-h-9 px-3 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
