'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useState} from 'react'

export default function ArticleTableActions({
  id,
  slug,
  status,
}: {
  id: string
  slug: string
  status: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function toggleStatus() {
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

  return (
    <div className="flex items-center gap-3 text-xs font-semibold justify-end">
      <Link href={`/admin/artikel/${id}`} className="text-brand hover:underline">
        Edit
      </Link>
      {status === 'PUBLISHED' && (
        <Link href={`/artikel/${slug}`} target="_blank" className="text-gray-600 hover:text-ink">
          Lihat
        </Link>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={toggleStatus}
        className="text-gray-600 hover:text-ink disabled:opacity-50"
      >
        {status === 'PUBLISHED' ? 'Jadikan Draft' : 'Publish'}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={handleDelete}
        className="text-red-600 hover:underline disabled:opacity-50"
      >
        Hapus
      </button>
    </div>
  )
}
