'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useState} from 'react'

export default function ArticleTableActions({
  id,
  slug,
  status,
  canPublish = true,
  layout = 'inline',
}: {
  id: string
  slug: string
  status: string
  canPublish?: boolean
  layout?: 'inline' | 'mobile-card'
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function toggleStatus() {
    if (!canPublish) return
    setBusy(true)
    const nextStatus = status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'
    await fetch(`/api/admin/articles/${id}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({status: nextStatus}),
    })
    router.refresh()
    setBusy(false)
  }

  async function handleDelete() {
    if (!confirm('Yakin ingin menghapus artikel ini? Tindakan ini tidak bisa dibatalkan.')) return
    setBusy(true)
    await fetch(`/api/admin/articles/${id}`, {method: 'DELETE'})
    router.refresh()
    setBusy(false)
  }

  const isLocked = !canPublish && (status === 'PUBLISHED' || status === 'SCHEDULED')
  const canModify = !isLocked

  if (layout === 'mobile-card') {
    return (
      <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-slate-100">
        {canModify && (
          <Link
            href={`/admin/artikel/${id}`}
            className="flex-1 min-w-[84px] min-h-10 rounded-lg bg-brand text-white text-xs font-bold inline-flex items-center justify-center"
          >
            Edit
          </Link>
        )}
        {canPublish && (
          <button
            type="button"
            disabled={busy}
            onClick={toggleStatus}
            className="flex-1 min-w-[96px] min-h-10 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold inline-flex items-center justify-center disabled:opacity-50 cursor-pointer"
          >
            {status === 'PUBLISHED' ? 'Jadikan Draft' : 'Publish'}
          </button>
        )}
        {status === 'PUBLISHED' && (
          <Link
            href={`/artikel/${slug}`}
            target="_blank"
            className="min-h-10 px-3.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center"
          >
            Lihat ↗
          </Link>
        )}
        {canModify && (
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            className="min-h-10 px-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold inline-flex items-center justify-center disabled:opacity-50 cursor-pointer"
          >
            Hapus
          </button>
        )}
        {!canModify && (
          <span className="text-xs font-medium text-slate-400">
            {status === 'SCHEDULED' ? 'Terkunci (Terjadwal)' : 'Terkunci (Sudah Tayang)'}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 text-xs font-semibold justify-end">
      {canModify && (
        <Link href={`/admin/artikel/${id}`} className="text-brand hover:underline">
          Edit
        </Link>
      )}
      {status === 'PUBLISHED' && (
        <Link href={`/artikel/${slug}`} target="_blank" className="text-slate-600 hover:text-ink">
          Lihat
        </Link>
      )}
      {canPublish && (
        <button
          type="button"
          disabled={busy}
          onClick={toggleStatus}
          className="text-slate-600 hover:text-ink disabled:opacity-50 cursor-pointer"
        >
          {status === 'PUBLISHED' ? 'Jadikan Draft' : 'Publish'}
        </button>
      )}
      {canModify && (
        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className="text-red-600 hover:underline disabled:opacity-50 cursor-pointer"
        >
          Hapus
        </button>
      )}
      {!canModify && (
        <span className="text-[11px] font-medium text-slate-400">
          {status === 'SCHEDULED' ? 'Terkunci (Terjadwal)' : 'Terkunci (Tayang)'}
        </span>
      )}
    </div>
  )
}
