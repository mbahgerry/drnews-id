'use client'

import {useState} from 'react'

export default function NewsletterDigestSender({
  subscriberCount,
}: {
  subscriberCount: number
}) {
  const [subject, setSubject] = useState('')
  const [limit, setLimit] = useState(5)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{type: 'ok' | 'warn' | 'err'; text: string} | null>(null)
  const [previewText, setPreviewText] = useState('')

  async function callDigest(previewOnly: boolean) {
    if (!previewOnly && subscriberCount === 0) {
      setNotice({type: 'err', text: 'Belum ada pelanggan newsletter.'})
      return
    }
    if (
      !previewOnly &&
      !confirm(`Kirim digest berita terbaru ke ${subscriberCount} pelanggan?`)
    ) {
      return
    }

    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          ...(subject.trim() ? {subject: subject.trim()} : {}),
          limit,
          previewOnly,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setNotice({type: 'err', text: data.message || 'Gagal memproses digest.'})
        return
      }
      if (data.text) setPreviewText(data.text)
      if (!data.configured) {
        setNotice({type: 'warn', text: data.message})
      } else if (data.sent) {
        setNotice({type: 'ok', text: data.message})
      } else {
        setNotice({type: 'ok', text: data.message || 'Pratinjau digest siap.'})
      }
    } catch {
      setNotice({type: 'err', text: 'Gagal menghubungi server.'})
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">
            Kirim Digest Berita Otomatis
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Mengirim rangkuman artikel tayang terbaru ke seluruh pelanggan via BCC (Resend API).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subjek email (opsional, otomatis pakai tanggal hari ini)"
          className="sm:col-span-7 min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:outline-none focus:border-brand"
        />
        <select
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          aria-label="Jumlah berita"
          className="sm:col-span-2 min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium focus:outline-none focus:border-brand"
        >
          <option value={3}>3 berita</option>
          <option value={5}>5 berita</option>
          <option value={7}>7 berita</option>
          <option value={10}>10 berita</option>
        </select>
        <div className="sm:col-span-3 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => callDigest(true)}
            className="flex-1 min-h-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            Pratinjau
          </button>
          <button
            type="button"
            disabled={busy || subscriberCount === 0}
            onClick={() => callDigest(false)}
            className="flex-1 min-h-9 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            {busy ? '...' : 'Kirim'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg px-3 py-2 text-xs font-medium border ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : notice.type === 'warn'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {previewText && (
        <textarea
          readOnly
          rows={5}
          value={previewText}
          className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] font-mono text-slate-700"
        />
      )}
    </div>
  )
}
