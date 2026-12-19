'use client'

import {useState} from 'react'

export default function PasswordChangeForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{type: 'ok' | 'error'; text: string} | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setMessage(null)

    if (newPassword.length < 8) {
      setMessage({type: 'error', text: 'Password baru minimal 8 karakter.'})
      return
    }
    if (newPassword !== confirmPassword) {
      setMessage({type: 'error', text: 'Konfirmasi password baru tidak sama.'})
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({currentPassword, newPassword}),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({type: 'error', text: data.message || 'Gagal mengganti password.'})
      } else {
        setMessage({type: 'ok', text: 'Password akun Anda berhasil diperbarui.'})
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {message && (
        <div
          role="alert"
          className={
            message.type === 'error'
              ? 'rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2.5'
              : 'rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-2.5'
          }
        >
          {message.text}
        </div>
      )}

      <div>
        <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
          Password Saat Ini
        </label>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
          Password Baru (min. 8 karakter)
        </label>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1">
          Ulangi Password Baru
        </label>
        <input
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="bg-brand hover:bg-brand-dark text-white font-bold px-5 py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50 cursor-pointer"
      >
        {saving ? 'Menyimpan...' : 'Simpan Password Baru'}
      </button>
    </form>
  )
}
