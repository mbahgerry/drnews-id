'use client'

import {useCallback, useEffect, useState} from 'react'

type MediaRecord = {
  id: string
  filename: string
  url: string
  originalName: string
  alt: string
  caption: string
  mimeType: string
  sizeBytes: number
  uploadedByName: string | null
  uploadedById: string | null
  usageCount: number
  createdAt: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function MediaLibraryManager({
  canManageAll,
  currentUserId,
}: {
  canManageAll: boolean
  currentUserId: string
}) {
  const [items, setItems] = useState<MediaRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [query, setQuery] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // State unggah baru
  const [uploading, setUploading] = useState(false)
  const [uploadAlt, setUploadAlt] = useState('')
  const [uploadCaption, setUploadCaption] = useState('')

  // State edit keterangan gambar
  const [editing, setEditing] = useState<MediaRecord | null>(null)
  const [editAlt, setEditAlt] = useState('')
  const [editCaption, setEditCaption] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadMedia = useCallback(async (targetPage: number, targetQuery: string) => {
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
      setTotal(data.total || 0)
      setPage(data.page || 1)
      setTotalPages(data.totalPages || 1)
    } catch {
      setError('Gagal menghubungi server.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadMedia(page, query)
  }, [loadMedia, page, query])

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    setError('')
    setNotice('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      if (uploadAlt.trim()) formData.append('alt', uploadAlt.trim())
      if (uploadCaption.trim()) formData.append('caption', uploadCaption.trim())

      const res = await fetch('/api/upload', {method: 'POST', body: formData})
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal mengunggah gambar.')
        return
      }
      setUploadAlt('')
      setUploadCaption('')
      setNotice(`Gambar "${file.name}" berhasil diunggah ke Media Library.`)
      setPage(1)
      await loadMedia(1, query)
    } catch {
      setError('Terjadi kesalahan saat mengunggah gambar.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  function openEdit(item: MediaRecord) {
    setEditing(item)
    setEditAlt(item.alt)
    setEditCaption(item.caption)
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    setSavingEdit(true)
    setError('')
    try {
      const res = await fetch(`/api/admin/media/${editing.id}`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({alt: editAlt, caption: editCaption}),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal menyimpan keterangan gambar.')
        return
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === editing.id
            ? {...item, alt: data.item.alt, caption: data.item.caption}
            : item,
        ),
      )
      setEditing(null)
      setNotice('Keterangan gambar & teks alt berhasil diperbarui.')
    } catch {
      setError('Gagal menghubungi server saat menyimpan perubahan.')
    } finally {
      setSavingEdit(false)
    }
  }

  async function handleDelete(item: MediaRecord) {
    const warnUsage =
      item.usageCount > 0
        ? `\n\nPerhatian: Gambar ini masih digunakan di ${item.usageCount} artikel sebagai gambar utama.`
        : ''
    if (!confirm(`Hapus gambar "${item.originalName || item.filename}" dari server?${warnUsage}`)) {
      return
    }
    setDeletingId(item.id)
    setError('')
    try {
      const res = await fetch(`/api/admin/media/${item.id}`, {method: 'DELETE'})
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal menghapus gambar.')
        return
      }
      setNotice('Gambar berhasil dihapus dari Media Library.')
      await loadMedia(page, query)
    } catch {
      setError('Gagal menghapus gambar.')
    } finally {
      setDeletingId(null)
    }
  }

  async function handleCopyUrl(item: MediaRecord) {
    try {
      await navigator.clipboard.writeText(item.url)
      setCopiedId(item.id)
      setTimeout(() => setCopiedId((curr) => (curr === item.id ? null : curr)), 2000)
    } catch {
      setError('Gagal menyalin URL ke clipboard.')
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPage(1)
    setQuery(searchInput.trim())
  }

  return (
    <div className="space-y-5">
      {/* Panel Upload Baru */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-ink">Unggah Gambar Baru</h2>
            <p className="text-xs text-slate-500">
              Format JPG, PNG, WebP, atau GIF (maks. 5 MB). Isi keterangan foto agar langsung tersimpan.
            </p>
          </div>
          <label className="min-h-11 px-4 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center cursor-pointer transition-colors shrink-0">
            <span>{uploading ? 'Mengunggah...' : '+ Pilih & Unggah'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Teks Alt / SEO (Opsional)
            </label>
            <input
              type="text"
              value={uploadAlt}
              onChange={(e) => setUploadAlt(e.target.value)}
              placeholder="Contoh: Suasana rapat redaksi DRFM Depok"
              className="w-full min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Keterangan / Caption Foto (Opsional)
            </label>
            <input
              type="text"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              placeholder="Contoh: Foto: Tim Liputan Dataradio.id / Dok. Pemkot Depok"
              className="w-full min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-brand"
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 font-medium">
          {notice}
        </div>
      )}

      {/* Pencarian & Total */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white border border-slate-200/90 rounded-xl p-3 sm:p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-2.5"
      >
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Cari nama file, alt text, atau keterangan foto..."
          className="flex-1 min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-brand"
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="min-h-10 px-4 rounded-lg bg-ink hover:bg-slate-800 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            Cari
          </button>
          {query && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                setQuery('')
                setPage(1)
              }}
              className="min-h-10 px-3 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Reset
            </button>
          )}
          <span className="text-xs text-slate-500 font-medium whitespace-nowrap pl-1">
            {total.toLocaleString('id-ID')} file
          </span>
        </div>
      </form>

      {/* Grid Media */}
      {loading ? (
        <div className="bg-white border border-slate-200/90 rounded-xl p-10 text-center text-sm text-slate-500">
          Memuat daftar media...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-xl p-10 text-center text-sm text-slate-500">
          {query
            ? 'Tidak ada gambar yang cocok dengan pencarian.'
            : 'Belum ada gambar di Media Library. Silakan unggah gambar pertama Anda di atas.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((item) => {
            const canDelete = canManageAll || item.uploadedById === currentUserId
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.alt || item.originalName || item.filename}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {item.usageCount > 0 && (
                    <span className="absolute top-2 right-2 bg-ink/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Dipakai {item.usageCount}x
                    </span>
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col gap-2">
                  <div className="min-w-0">
                    <p
                      className="text-xs font-bold text-ink truncate"
                      title={item.originalName || item.filename}
                    >
                      {item.originalName || item.filename}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {formatBytes(item.sizeBytes)} · {formatDate(item.createdAt)}
                      {item.uploadedByName ? ` · ${item.uploadedByName}` : ''}
                    </p>
                  </div>

                  {item.caption || item.alt ? (
                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 border border-slate-100 rounded-md px-2 py-1.5">
                      {item.caption || item.alt}
                    </p>
                  ) : (
                    <p className="text-[11px] italic text-slate-400">
                      Belum ada keterangan gambar
                    </p>
                  )}

                  <div className="mt-auto pt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="flex-1 min-h-9 rounded-lg bg-brand/10 hover:bg-brand/15 text-brand text-[11px] font-bold px-2.5 cursor-pointer"
                    >
                      Edit Keterangan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item)}
                      className="min-h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold px-2.5 cursor-pointer"
                    >
                      {copiedId === item.id ? 'Disalin!' : 'Salin URL'}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item)}
                        className="min-h-9 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-semibold px-2.5 disabled:opacity-50 cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Paginasi */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
          >
            ← Sebelumnya
          </button>
          <span className="text-xs text-slate-600 font-medium px-2">
            Halaman {page} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
          >
            Berikutnya →
          </button>
        </div>
      )}

      {/* Modal Edit Keterangan Gambar */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={editing.url}
                alt={editAlt || editing.originalName || editing.filename}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 space-y-4">
              <div>
                <h3 className="font-serif text-lg font-black text-ink">
                  Edit Keterangan Gambar
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">{editing.url}</p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Teks Alt (SEO &amp; Aksesibilitas)
                </label>
                <input
                  type="text"
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  placeholder="Deskripsi singkat isi foto"
                  maxLength={220}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Keterangan / Caption Foto
                </label>
                <textarea
                  rows={3}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  placeholder="Keterangan yang menjelaskan konteks foto atau kredit fotografer"
                  maxLength={500}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="min-h-10 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-10 px-4 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? 'Menyimpan...' : 'Simpan Keterangan'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
