'use client'

import {useEffect, useState} from 'react'

type CommentItem = {
  id: string
  authorName: string
  content: string
  createdAt: string
}

type ReactionKey = 'like' | 'helpful' | 'insightful' | 'surprised'

const REACTIONS: {key: ReactionKey; emoji: string; label: string}[] = [
  {key: 'like', emoji: '👍', label: 'Suka'},
  {key: 'helpful', emoji: '💡', label: 'Bermanfaat'},
  {key: 'insightful', emoji: '🧠', label: 'Wawasan'},
  {key: 'surprised', emoji: '😮', label: 'Menarik'},
]

function formatCommentDate(iso: string): string {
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

export default function ArticleEngagement({slug}: {slug: string}) {
  const [counts, setCounts] = useState<Record<ReactionKey, number>>({
    like: 0,
    helpful: 0,
    insightful: 0,
    surprised: 0,
  })
  const [reacted, setReacted] = useState<Record<string, boolean>>({})
  const [comments, setComments] = useState<CommentItem[]>([])
  const [loading, setLoading] = useState(true)

  const [authorName, setAuthorName] = useState('')
  const [authorEmail, setAuthorEmail] = useState('')
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{type: 'ok' | 'err'; text: string} | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`drnews_reacted_${slug}`)
      if (saved) setReacted(JSON.parse(saved))
    } catch {
      // Abaikan
    }

    fetch(`/api/articles/${encodeURIComponent(slug)}/engage`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return
        if (data.reactions) setCounts((prev) => ({...prev, ...data.reactions}))
        if (Array.isArray(data.comments)) setComments(data.comments)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [slug])

  async function handleReaction(key: ReactionKey) {
    if (reacted[key]) return

    setCounts((prev) => ({...prev, [key]: (prev[key] || 0) + 1}))
    const nextReacted = {...reacted, [key]: true}
    setReacted(nextReacted)
    try {
      localStorage.setItem(`drnews_reacted_${slug}`, JSON.stringify(nextReacted))
    } catch {
      // Abaikan
    }

    try {
      const res = await fetch(`/api/articles/${encodeURIComponent(slug)}/reactions`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({type: key}),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.reaction && typeof data.reaction.count === 'number') {
          setCounts((prev) => ({...prev, [key]: data.reaction.count}))
        }
      }
    } catch {
      // Biarkan UI optimistik tetap responsif
    }
  }

  async function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault()
    setFeedback(null)
    setSubmitting(true)
    try {
      const res = await fetch(`/api/articles/${encodeURIComponent(slug)}/comments`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          authorName: authorName.trim(),
          authorEmail: authorEmail.trim(),
          content: content.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFeedback({type: 'err', text: data.message || 'Gagal mengirim komentar.'})
        return
      }
      setAuthorName('')
      setAuthorEmail('')
      setContent('')
      setFeedback({
        type: 'ok',
        text: data.message || 'Komentar berhasil dikirim dan menunggu moderasi redaksi.',
      })
    } catch {
      setFeedback({type: 'err', text: 'Gagal menghubungi server. Coba lagi.'})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mt-10 pt-8 border-t border-slate-200 space-y-8">
      {/* Reaksi Pembaca */}
      <div>
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
          Bagaimana pendapat Anda tentang berita ini?
        </h2>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          {REACTIONS.map((item) => {
            const active = Boolean(reacted[item.key])
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleReaction(item.key)}
                disabled={active}
                className={`min-h-10 px-3.5 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-brand/10 border-brand text-brand'
                    : 'bg-white border-slate-300 text-slate-700 hover:border-brand hover:text-brand'
                }`}
              >
                <span aria-hidden="true">{item.emoji}</span>
                <span>{item.label}</span>
                <span className="tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {counts[item.key] || 0}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Kolom Komentar */}
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl sm:text-2xl font-black tracking-tight text-ink">
            Komentar Pembaca
            {comments.length > 0 && (
              <span className="ml-2 text-sm font-sans font-bold text-slate-500">
                ({comments.length})
              </span>
            )}
          </h2>
        </div>

        <form
          onSubmit={handleSubmitComment}
          className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Nama <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Nama Anda"
                className="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Email (Opsional, tidak dipublikasikan)
              </label>
              <input
                type="email"
                maxLength={160}
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Komentar <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={1500}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tulis tanggapan yang santun dan relevan..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          {feedback && (
            <div
              className={`rounded-lg px-3.5 py-2.5 text-xs sm:text-sm font-medium border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
            <p className="text-[11px] text-slate-500">
              Komentar akan tampil setelah dimoderasi redaksi sesuai Pedoman Media Siber.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 px-5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer shrink-0"
            >
              {submitting ? 'Mengirim...' : 'Kirim Komentar'}
            </button>
          </div>
        </form>

        {/* Daftar Komentar yang Disetujui */}
        {loading ? (
          <p className="text-xs text-slate-400">Memuat komentar...</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-slate-500">
            Belum ada komentar. Jadilah yang pertama memberikan tanggapan.
          </p>
        ) : (
          <div className="space-y-3">
            {comments.map((c) => (
              <article
                key={c.id}
                className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink">{c.authorName}</p>
                  <time className="text-[11px] text-slate-400 shrink-0">
                    {formatCommentDate(c.createdAt)}
                  </time>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {c.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
