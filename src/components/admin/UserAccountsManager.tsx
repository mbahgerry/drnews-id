'use client'

import {useState} from 'react'
import {useRouter} from 'next/navigation'

type Role = 'ADMIN' | 'EDITOR' | 'REPORTER'

export type ManagedUser = {
  id: string
  email: string
  name: string
  role: Role
  authorId: string | null
  createdAt: string
  author: {id: string; name: string; slug: string} | null
  _count: {articles: number}
}

type AuthorOption = {id: string; name: string; slug: string}

function roleMeta(role: Role) {
  if (role === 'ADMIN') {
    return {label: 'Admin', badge: 'bg-brand/10 text-brand border border-brand/20'}
  }
  if (role === 'EDITOR') {
    return {label: 'Redaktur', badge: 'bg-amber-100 text-amber-800 border border-amber-200'}
  }
  return {label: 'Wartawan', badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200'}
}

function generateStrongPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const arr = new Uint8Array(10)
  crypto.getRandomValues(arr)
  const core = Array.from(arr, (b) => chars[b % chars.length]).join('')
  return `DR_${core}!`
}

export default function UserAccountsManager({
  users,
  authors,
  currentUserId,
}: {
  users: ManagedUser[]
  authors: AuthorOption[]
  currentUserId: string
}) {
  const router = useRouter()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('REPORTER')
  const [authorId, setAuthorId] = useState('')
  const [createAuthorProfile, setCreateAuthorProfile] = useState(true)
  const [saving, setSaving] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editRole, setEditRole] = useState<Role>('REPORTER')
  const [editAuthorId, setEditAuthorId] = useState('')
  const [editPassword, setEditPassword] = useState('')
  const [updating, setUpdating] = useState(false)

  const [notice, setNotice] = useState<{type: 'ok' | 'error'; text: string} | null>(null)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setNotice(null)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          authorId: authorId || null,
          createAuthorProfile: !authorId && createAuthorProfile,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setNotice({type: 'error', text: data.message || 'Gagal membuat akun.'})
      } else {
        setNotice({
          type: 'ok',
          text: `Akun ${data.user?.email} (${roleMeta(role).label}) berhasil dibuat. Silakan berikan email & password awal ini kepada yang bersangkutan.`,
        })
        setName('')
        setEmail('')
        setPassword('')
        setRole('REPORTER')
        setAuthorId('')
        router.refresh()
      }
    } finally {
      setSaving(false)
    }
  }

  function startEdit(u: ManagedUser) {
    setEditingId(u.id)
    setEditName(u.name)
    setEditRole(u.role)
    setEditAuthorId(u.authorId || '')
    setEditPassword('')
    setNotice(null)
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()
    if (!editingId) return
    setUpdating(true)
    setNotice(null)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          id: editingId,
          name: editName.trim(),
          role: editRole,
          authorId: editAuthorId || null,
          ...(editPassword.trim() ? {newPassword: editPassword.trim()} : {}),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setNotice({type: 'error', text: data.message || 'Gagal memperbarui akun.'})
      } else {
        setNotice({
          type: 'ok',
          text: editPassword.trim()
            ? 'Akun & password berhasil diperbarui (sesi lama akun tersebut telah dikeluarkan).'
            : 'Perubahan akun berhasil disimpan.',
        })
        setEditingId(null)
        setEditPassword('')
        router.refresh()
      }
    } finally {
      setUpdating(false)
    }
  }

  async function handleDelete(u: ManagedUser) {
    if (
      !confirm(
        `Hapus akun login "${u.name}" (${u.email})? Berita yang sudah dibuat tetap tersimpan.`,
      )
    ) {
      return
    }
    setNotice(null)
    const res = await fetch(`/api/admin/users?id=${u.id}`, {method: 'DELETE'})
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setNotice({type: 'error', text: data.message || 'Gagal menghapus akun.'})
      return
    }
    if (editingId === u.id) setEditingId(null)
    setNotice({type: 'ok', text: `Akun ${u.email} berhasil dihapus.`})
    router.refresh()
  }

  return (
    <section className="space-y-4">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Form Tambah Akun Login */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl p-4 sm:p-6 shadow-2xs">
          <h2 className="font-serif text-lg sm:text-xl font-black text-ink mb-1">
            Buat Akun Login Wartawan / Redaktur
          </h2>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
            <strong>Wartawan</strong> hanya bisa menulis &amp; simpan <em>Draft</em> berita sendiri.{' '}
            <strong>Redaktur</strong> bisa meninjau &amp; menerbitkan semua berita.{' '}
            <strong>Admin</strong> memiliki akses penuh.
          </p>

          <form onSubmit={handleCreate} className="space-y-3.5">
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
                className="w-full min-h-11 sm:min-h-0 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
                Email Login *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="wartawan@dataradio.id"
                className="w-full min-h-11 sm:min-h-0 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 whitespace-nowrap">
                  Password Awal *
                </label>
                <button
                  type="button"
                  onClick={() => setPassword(generateStrongPassword())}
                  className="text-xs font-bold text-brand hover:underline whitespace-nowrap shrink-0 py-1 px-2 -my-1 cursor-pointer"
                >
                  Buat Acak
                </button>
              </div>
              <input
                type="text"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter..."
                className="w-full min-h-11 sm:min-h-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
                Peran Akses *
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full min-h-11 sm:min-h-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:border-brand"
              >
                <option value="REPORTER">Wartawan (Tulis &amp; Simpan Draft Sendiri)</option>
                <option value="EDITOR">Redaktur (Terbitkan &amp; Edit Semua Berita)</option>
                <option value="ADMIN">Admin (Akses Penuh &amp; Kelola Akun)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
                Tautkan Profil Penulis (Byline Berita)
              </label>
              <select
                value={authorId}
                onChange={(e) => setAuthorId(e.target.value)}
                className="w-full min-h-11 sm:min-h-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand"
              >
                <option value="">— Belum pilih / buat otomatis —</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} (/penulis/{a.slug})
                  </option>
                ))}
              </select>
              {!authorId && (
                <label className="flex items-center gap-2 text-xs text-slate-600 mt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createAuthorProfile}
                    onChange={(e) => setCreateAuthorProfile(e.target.checked)}
                  />
                  Otomatis buat profil Penulis dengan nama di atas
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-11 bg-brand hover:bg-brand-dark text-white font-bold py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Membuat Akun...' : '+ Tambah Akun Login'}
            </button>
          </form>
        </div>

        {/* Daftar Akun Login Aktif */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl p-4 sm:p-6 shadow-2xs">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-serif text-xl font-black text-ink">
                Akun Login Redaksi ({users.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Semua akun masuk lewat <code>/admin/login</code> dan bisa mengganti password sendiri di{' '}
                <strong>Akun Saya</strong>.
              </p>
            </div>
          </div>

          <ul className="divide-y divide-slate-100">
            {users.map((u) => {
              const meta = roleMeta(u.role)
              const isEditing = editingId === u.id
              const isSelf = u.id === currentUserId

              return (
                <li key={u.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-ink">{u.name}</span>
                        <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${meta.badge}`}>
                          {meta.label}
                        </span>
                        {isSelf && (
                          <span className="text-[10px] font-bold uppercase text-slate-400">
                            (Anda)
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">{u.email}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Profil Penulis:{' '}
                        <span className="text-slate-600 font-medium">
                          {u.author ? u.author.name : 'Belum ditautkan'}
                        </span>
                        {' · '}
                        {u._count.articles} naskah dibuat
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold shrink-0">
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingId(null) : startEdit(u))}
                        className="min-h-9 px-3 py-1.5 rounded-lg bg-brand/10 text-brand hover:bg-brand hover:text-white transition-colors cursor-pointer"
                      >
                        {isEditing ? 'Tutup' : 'Edit / Reset'}
                      </button>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          className="min-h-9 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <form
                      onSubmit={handleUpdate}
                      className="mt-3.5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                            Nama
                          </label>
                          <input
                            type="text"
                            required
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                            Peran
                          </label>
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value as Role)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-brand"
                          >
                            <option value="REPORTER">Wartawan</option>
                            <option value="EDITOR">Redaktur</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                            Profil Penulis Tertaut
                          </label>
                          <select
                            value={editAuthorId}
                            onChange={(e) => setEditAuthorId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
                          >
                            <option value="">— Tanpa tautan —</option>
                            {authors.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-[11px] font-bold uppercase text-slate-600">
                              Reset Password (Opsional)
                            </label>
                            <button
                              type="button"
                              onClick={() => setEditPassword(generateStrongPassword())}
                              className="text-[10px] font-bold text-brand hover:underline cursor-pointer"
                            >
                              Acak
                            </button>
                          </div>
                          <input
                            type="text"
                            minLength={8}
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder="Kosongkan jika tidak ganti"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-brand"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={updating}
                          className="bg-ink hover:bg-slate-800 text-white text-xs font-bold px-4 py-1.5 rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          {updating ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="text-xs font-semibold text-slate-600 hover:text-ink px-3 py-1.5 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
