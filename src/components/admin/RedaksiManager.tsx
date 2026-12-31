'use client'

import {useState} from 'react'
import {useRouter} from 'next/navigation'
import NewsletterDigestSender from './NewsletterDigestSender'
import {formatDateShort} from '@/lib/utils'

type AuthorItem = {
  id: string
  name: string
  slug: string
  bio: string | null
  imageUrl: string | null
  _count: {articles: number}
}

type SubscriberItem = {
  id: string
  email: string
  source: string | null
  subscribedAt: string
}

export default function RedaksiManager({
  authors,
  subscribers,
  showSubscribers = true,
}: {
  authors: AuthorItem[]
  subscribers: SubscriberItem[]
  showSubscribers?: boolean
}) {
  const router = useRouter()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<{type: 'ok' | 'error'; text: string} | null>(null)
  const [subQuery, setSubQuery] = useState('')

  function startEdit(author: AuthorItem) {
    setEditingId(author.id)
    setName(author.name)
    setBio(author.bio || '')
    setImageUrl(author.imageUrl || '')
    setNotice(null)
  }

  function resetForm() {
    setEditingId(null)
    setName('')
    setBio('')
    setImageUrl('')
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', {method: 'POST', body: fd})
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.url) {
        setImageUrl(data.url)
      } else {
        setNotice({type: 'error', text: data.message || 'Gagal mengunggah foto penulis.'})
      }
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  async function handleSubmitAuthor(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    setNotice(null)
    try {
      const res = await fetch('/api/admin/authors', {
        method: editingId ? 'PATCH' : 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          ...(editingId ? {id: editingId} : {}),
          name: name.trim(),
          bio: bio.trim() || null,
          imageUrl: imageUrl.trim() || null,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setNotice({type: 'error', text: data.message || 'Gagal menyimpan penulis.'})
      } else {
        setNotice({
          type: 'ok',
          text: editingId ? 'Profil penulis diperbarui.' : 'Penulis baru berhasil ditambahkan.',
        })
        resetForm()
        router.refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  async function deleteAuthor(author: AuthorItem) {
    if (
      !confirm(
        `Hapus penulis "${author.name}"? (${author._count.articles} berita tidak ikut terhapus, hanya kolom penulisnya dikosongkan.)`,
      )
    ) {
      return
    }
    await fetch(`/api/admin/authors?id=${author.id}`, {method: 'DELETE'})
    if (editingId === author.id) resetForm()
    router.refresh()
  }

  async function deleteSubscriber(id: string) {
    if (!confirm('Hapus email ini dari daftar pelanggan buletin?')) return
    await fetch(`/api/admin/subscribers?id=${id}`, {method: 'DELETE'})
    router.refresh()
  }

  function exportSubscribersCsv() {
    const header = 'email,source,subscribedAt'
    const rows = subscribers.map((s) =>
      [s.email, s.source || '', s.subscribedAt]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(','),
    )
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'})
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pelanggan-dataradio-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredSubs = subscribers.filter(
    (s) => !subQuery.trim() || s.email.toLowerCase().includes(subQuery.trim().toLowerCase()),
  )

  return (
    <div className="space-y-8">
      {notice && (
        <div
          role="alert"
          className={
            notice.type === 'error'
              ? 'rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3'
              : 'rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-3'
          }
        >
          {notice.text}
        </div>
      )}

      {/* Bagian 1: Manajemen Penulis / Wartawan */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl p-4 sm:p-6 shadow-2xs">
          <h2 className="font-serif text-xl font-black text-ink mb-1">
            {editingId ? 'Edit Penulis / Wartawan' : 'Tambah Penulis / Wartawan'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Profil penulis tampil di byline berita dan halaman <code>/penulis/[slug]</code> untuk
            memperkuat kredibilitas E-E-A-T redaksi.
          </p>

          <form onSubmit={handleSubmitAuthor} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Supiyadi Ahmad"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
                Bio Singkat / Jabatan Redaksi
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Wartawan liputan pemerintahan Kota Depok di Dataradio.id..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
                Foto Profil (Opsional)
              </label>
              <div className="flex items-center gap-3 mb-2">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt={name || 'Foto penulis'}
                    className="w-12 h-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-400">
                    FOTO
                  </div>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploading}
                  className="text-xs text-slate-600 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-slate-100 file:text-slate-700 file:font-semibold hover:file:bg-slate-200"
                />
              </div>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Atau tempel URL foto (/uploads/... atau https://...)"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex-1 bg-brand hover:bg-brand-dark text-white font-bold py-2 rounded-lg text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Penulis'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl p-4 sm:p-6 shadow-2xs">
          <h2 className="font-serif text-lg sm:text-xl font-black text-ink mb-4">
            Tim Penulis ({authors.length})
          </h2>

          <ul className="divide-y divide-slate-100">
            {authors.map((a) => (
              <li key={a.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {a.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.imageUrl}
                      alt={a.name}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-brand/10 text-brand font-bold text-sm flex items-center justify-center shrink-0">
                      {a.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-ink text-sm">
                      {a.name}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        · {a._count.articles} berita
                      </span>
                    </p>
                    <p className="text-xs text-slate-400 font-mono truncate">/penulis/{a.slug}</p>
                    {a.bio && (
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{a.bio}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold shrink-0 pl-13 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => startEdit(a)}
                    className="min-h-9 px-3 py-1.5 rounded-lg bg-brand/10 text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAuthor(a)}
                    className="min-h-9 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Bagian 2: Pelanggan Buletin Newsletter (khusus Admin) */}
      {showSubscribers && (
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-serif text-xl font-black text-ink">
              Pelanggan Buletin Newsletter ({subscribers.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar pembaca yang mendaftar melalui form buletin di beranda. Ekspor ke CSV untuk
              pengiriman newsletter berkala.
            </p>
          </div>
          {subscribers.length > 0 && (
            <button
              type="button"
              onClick={exportSubscribersCsv}
              className="bg-ink hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
            >
              Ekspor CSV ↓
            </button>
          )}
        </div>

        <NewsletterDigestSender subscriberCount={subscribers.length} />

        {subscribers.length > 0 && (
          <input
            type="search"
            value={subQuery}
            onChange={(e) => setSubQuery(e.target.value)}
            placeholder="Cari alamat email pelanggan..."
            className="w-full max-w-sm rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm mb-4 focus:outline-none focus:bg-white focus:border-brand"
          />
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-y border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Sumber</th>
                <th className="px-4 py-2.5">Tanggal Daftar</th>
                <th className="px-4 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSubs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-slate-400">
                    {subscribers.length === 0
                      ? 'Belum ada pelanggan buletin yang terdaftar.'
                      : 'Tidak ada email yang cocok dengan pencarian.'}
                  </td>
                </tr>
              ) : (
                filteredSubs.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-medium text-ink">{s.email}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{s.source || 'beranda'}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {formatDateShort(s.subscribedAt)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteSubscriber(s.id)}
                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
      )}
    </div>
  )
}
