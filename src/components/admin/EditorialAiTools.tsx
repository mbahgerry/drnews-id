'use client'

import {useState} from 'react'

type DistributionResult = {
  titles: string[]
  metaTitle: string
  metaDescription: string
  instagramCaption: string
  xThread: string[]
  whatsappBroadcast: string
  radioScript: string
}

type QualityCheckResult = {
  score: number
  summary: string
  fiveW1H: {
    who: boolean
    what: boolean
    when: boolean
    where: boolean
    why: boolean
    how: boolean
  }
  issues: string[]
  suggestions: string[]
  mediaSiberNote: string
}

function stripHtmlClient(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

export default function EditorialAiTools({
  title,
  slug,
  excerpt,
  contentHtml,
  onApplyTitle,
  onApplySeo,
  onApplyDraft,
}: {
  title: string
  slug: string
  excerpt: string
  contentHtml: string
  onApplyTitle: (nextTitle: string) => void
  onApplySeo: (metaTitle: string, metaDescription: string) => void
  onApplyDraft: (draft: {title: string; excerpt: string; bodyHtml: string}) => void
}) {
  const [activeModal, setActiveModal] = useState<'dist' | 'quality' | 'press' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const [distribution, setDistribution] = useState<DistributionResult | null>(null)
  const [quality, setQuality] = useState<QualityCheckResult | null>(null)

  const [pressSource, setPressSource] = useState('')
  const [pressAngle, setPressAngle] = useState('')

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800)
    } catch {
      setError('Gagal menyalin teks ke clipboard.')
    }
  }

  async function runDistribution() {
    setActiveModal('dist')
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/ai/distribution', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title,
          slug,
          excerpt,
          bodyText: stripHtmlClient(contentHtml),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal membuat paket distribusi AI.')
        return
      }
      setDistribution(data.distribution)
    } catch {
      setError('Gagal menghubungi server AI.')
    } finally {
      setBusy(false)
    }
  }

  async function runQualityCheck() {
    setActiveModal('quality')
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/ai/quality-check', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title,
          excerpt,
          bodyText: stripHtmlClient(contentHtml),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal memeriksa kualitas naskah.')
        return
      }
      setQuality(data.check)
    } catch {
      setError('Gagal menghubungi server AI.')
    } finally {
      setBusy(false)
    }
  }

  async function runPressRelease() {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/ai/press-release', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          sourceText: pressSource,
          angle: pressAngle,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.message || 'Gagal merangkum siaran pers.')
        return
      }
      if (data.draft) {
        onApplyDraft(data.draft)
        setActiveModal(null)
        setPressSource('')
        setPressAngle('')
      }
    } catch {
      setError('Gagal menghubungi server AI.')
    } finally {
      setBusy(false)
    }
  }

  const fiveWLabels: Array<[keyof QualityCheckResult['fiveW1H'], string]> = [
    ['who', 'Who (Siapa)'],
    ['what', 'What (Apa)'],
    ['when', 'When (Kapan)'],
    ['where', 'Where (Di mana)'],
    ['why', 'Why (Mengapa)'],
    ['how', 'How (Bagaimana)'],
  ]

  return (
    <>
      <div className="pt-2 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={runDistribution}
          className="w-full min-h-9 rounded-lg bg-brand/90 hover:bg-brand text-white text-xs font-bold px-3 transition-colors cursor-pointer"
        >
          Distribusi, SEO &amp; Skrip Radio DRFM
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={runQualityCheck}
            className="min-h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold px-2.5 transition-colors cursor-pointer"
          >
            Cek 5W+1H &amp; PUEBI
          </button>
          <button
            type="button"
            onClick={() => {
              setError('')
              setActiveModal('press')
            }}
            className="min-h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold px-2.5 transition-colors cursor-pointer"
          >
            Rangkum Siaran Pers
          </button>
        </div>
      </div>

      {/* Modal Distribusi & SEO AI */}
      {activeModal === 'dist' && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-ink rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-black">Panel Distribusi, SEO &amp; Radio AI</h3>
                <p className="text-xs text-slate-500">
                  Alternatif judul, meta SEO, caption medsos, broadcast WA, &amp; skrip penyiar DRFM.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-xs font-medium">
                  {error}
                </div>
              )}
              {busy ? (
                <p className="text-center py-10 text-slate-500">Sedang menyusun paket distribusi...</p>
              ) : distribution ? (
                <>
                  {/* Alternatif Judul */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Alternatif Judul
                    </h4>
                    <div className="space-y-1.5">
                      {distribution.titles.map((t, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                        >
                          <span className="text-xs font-medium text-ink">{t}</span>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyTitle(t)
                              setActiveModal(null)
                            }}
                            className="text-[11px] font-bold text-brand hover:underline shrink-0 cursor-pointer"
                          >
                            Pakai
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Meta SEO */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Meta SEO
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          onApplySeo(distribution.metaTitle, distribution.metaDescription)
                          setActiveModal(null)
                        }}
                        className="text-[11px] font-bold bg-brand text-white px-2.5 py-1 rounded-md cursor-pointer"
                      >
                        Terapkan ke Form SEO
                      </button>
                    </div>
                    <p className="text-xs"><strong>Title:</strong> {distribution.metaTitle}</p>
                    <p className="text-xs text-slate-600"><strong>Desc:</strong> {distribution.metaDescription}</p>
                  </div>

                  {/* Skrip Penyiar Radio DRFM */}
                  <div className="rounded-xl border border-brand/25 bg-brand/5 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-brand">
                        Skrip Bacaan Penyiar Radio DRFM (30–45 detik)
                      </h4>
                      <button
                        type="button"
                        onClick={() => copyText('radio', distribution.radioScript)}
                        className="text-[11px] font-bold text-brand hover:underline cursor-pointer"
                      >
                        {copiedKey === 'radio' ? 'Disalin!' : 'Salin'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {distribution.radioScript}
                    </p>
                  </div>

                  {/* Caption IG / TikTok / FB */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Caption IG / TikTok / Facebook
                      </h4>
                      <button
                        type="button"
                        onClick={() => copyText('ig', distribution.instagramCaption)}
                        className="text-[11px] font-bold text-brand hover:underline cursor-pointer"
                      >
                        {copiedKey === 'ig' ? 'Disalin!' : 'Salin'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {distribution.instagramCaption}
                    </p>
                  </div>

                  {/* WhatsApp / Telegram */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Broadcast WhatsApp / Telegram
                      </h4>
                      <button
                        type="button"
                        onClick={() => copyText('wa', distribution.whatsappBroadcast)}
                        className="text-[11px] font-bold text-brand hover:underline cursor-pointer"
                      >
                        {copiedKey === 'wa' ? 'Disalin!' : 'Salin'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {distribution.whatsappBroadcast}
                    </p>
                  </div>

                  {/* Thread X */}
                  <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Thread X (Twitter)
                      </h4>
                      <button
                        type="button"
                        onClick={() => copyText('x', distribution.xThread.join('\n\n---\n\n'))}
                        className="text-[11px] font-bold text-brand hover:underline cursor-pointer"
                      >
                        {copiedKey === 'x' ? 'Disalin!' : 'Salin Semua'}
                      </button>
                    </div>
                    <div className="space-y-2">
                      {distribution.xThread.map((tw, idx) => (
                        <p
                          key={idx}
                          className="text-xs text-slate-700 bg-slate-50 rounded-lg p-2.5 border border-slate-100"
                        >
                          <strong className="text-slate-400 mr-1">{idx + 1}.</strong>
                          {tw}
                        </p>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Modal Cek Kualitas Redaksi */}
      {activeModal === 'quality' && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-ink rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-black">Cek Kualitas Redaksi AI</h3>
                <p className="text-xs text-slate-500">
                  Evaluasi PUEBI/EYD V, kelengkapan 5W+1H, dan Pedoman Media Siber.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-xs font-medium">
                  {error}
                </div>
              )}
              {busy ? (
                <p className="text-center py-10 text-sm text-slate-500">Sedang memeriksa naskah...</p>
              ) : quality ? (
                <>
                  <div className="flex items-center gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div
                      className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black shrink-0 ${
                        quality.score >= 80
                          ? 'bg-emerald-100 text-emerald-800'
                          : quality.score >= 60
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {quality.score}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {quality.summary}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                      Kelengkapan 5W+1H
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {fiveWLabels.map(([key, label]) => {
                        const ok = quality.fiveW1H[key]
                        return (
                          <div
                            key={key}
                            className={`rounded-lg px-3 py-2 text-xs font-bold border ${
                              ok
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-red-50 border-red-200 text-red-700'
                            }`}
                          >
                            {ok ? '✓ ' : '✗ '}
                            {label}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {quality.issues.length > 0 && (
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-red-700 mb-1.5">
                        Temuan / Potensi Masalah
                      </h4>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                        {quality.issues.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {quality.suggestions.length > 0 && (
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-brand mb-1.5">
                        Saran Perbaikan
                      </h4>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                        {quality.suggestions.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {quality.mediaSiberNote && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                      <strong>Catatan Pedoman Media Siber:</strong> {quality.mediaSiberNote}
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Modal Rangkum Siaran Pers */}
      {activeModal === 'press' && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-ink rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-black">Asisten Rangkum Siaran Pers</h3>
                <p className="text-xs text-slate-500">
                  Tempel siaran pers / catatan lapangan mentah untuk dijadikan draf berita 5W+1H.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-9 px-3 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Fokus / Sudut Pandang (Opsional)
                </label>
                <input
                  type="text"
                  value={pressAngle}
                  onChange={(e) => setPressAngle(e.target.value)}
                  placeholder="Contoh: Tekankan dampak bagi warga Kota Depok"
                  className="w-full min-h-10 rounded-lg border border-slate-300 px-3 text-xs sm:text-sm focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Teks Siaran Pers / Catatan Lapangan
                </label>
                <textarea
                  rows={8}
                  value={pressSource}
                  onChange={(e) => setPressSource(e.target.value)}
                  placeholder="Tempel teks siaran pers atau catatan mentah di sini..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-brand"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-xs font-medium">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="min-h-10 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={busy || pressSource.trim().length < 30}
                  onClick={runPressRelease}
                  className="min-h-10 px-4 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Merangkum...' : 'Buat Draf & Masukkan ke Editor'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
