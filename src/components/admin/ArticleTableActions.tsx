'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useState} from 'react'

export default function ArticleTableActions({
  id,
  slug,
  status,
  canPublish = true,
}: {
  id: string
  slug: string
  status: string
  canPublish?: boolean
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

  const canModify = canPublish || status !== 'PUBLISHED'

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
        <span className="text-[11px] font-medium text-slate-400">Terkunci (Tayang)</span>
      )}
    </div>
  )
}
