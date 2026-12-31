'use client'

import {useMemo, useState} from 'react'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import RichTextEditor from './RichTextEditor'
import MediaPickerModal from './MediaPickerModal'
import EditorialAiTools from './EditorialAiTools'
import {sanitizeArticleHtml} from '@/lib/content'

type Option = {id: string; title?: string; name?: string}

export type EditableArticle = {
  id?: string
  title: string
  slug: string
  excerpt: string
  contentHtml: string
  mainImageUrl: string
  mainImageAlt: string
  status: 'DRAFT' | 'IN_REVIEW' | 'SCHEDULED' | 'PUBLISHED'
  revisionNote: string
  isHeadline: boolean
  isTrending: boolean
  aiInsight: string
  videoEmbed: string
  twitterEmbed: string
  metaTitle: string
  metaDescription: string
  noIndex: boolean
  publishedAt: string
  categoryId: string
  authorId: string
  tagIds: string[]
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function ArticleEditor({
  initial,
  categories,
  authors,
  initialTags,
  canPublish = true,
  lockedAuthorId = null,
}: {
  initial?: Partial<EditableArticle>
  categories: Option[]
  authors: Option[]
  initialTags: Option[]
  canPublish?: boolean
  lockedAuthorId?: string | null
}) {
  const router = useRouter()
  const isEdit = Boolean(initial?.id)

  const [form, setForm] = useState<EditableArticle>({
    id: initial?.id,
    title: initial?.title || '',
    slug: initial?.slug || '',
    excerpt: initial?.excerpt || '',
    contentHtml: initial?.contentHtml || '',
    mainImageUrl: initial?.mainImageUrl || '',
    mainImageAlt: initial?.mainImageAlt || '',
    status: initial?.status || 'DRAFT',
    revisionNote: initial?.revisionNote || '',
    isHeadline: initial?.isHeadline ?? false,
    isTrending: initial?.isTrending ?? false,
    aiInsight: initial?.aiInsight || '',
    videoEmbed: initial?.videoEmbed || '',
    twitterEmbed: initial?.twitterEmbed || '',
    metaTitle: initial?.metaTitle || '',
    metaDescription: initial?.metaDescription || '',
    noIndex: initial?.noIndex ?? false,
    publishedAt: toDatetimeLocalValue(initial?.publishedAt),
    categoryId: initial?.categoryId || categories[0]?.id || '',
    authorId: initial?.authorId || authors[0]?.id || '',
    tagIds: initial?.tagIds || [],
  })

  const [tags, setTags] = useState<Option[]>(initialTags)
  const [tagSearch, setTagSearch] = useState('')
  const [creatingTag, setCreatingTag] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false)
  const [seoOpenMobile, setSeoOpenMobile] = useState(
    Boolean(initial?.metaTitle || initial?.metaDescription || initial?.videoEmbed || initial?.aiInsight),
  )
  const [aiLoading, setAiLoading] = useState<'improve' | 'taxonomy' | 'insight' | 'caption' | null>(null)
  const [aiProvider, setAiProvider] = useState<'auto' | 'gemini' | 'anthropic'>('auto')
  const [aiSuggestions, setAiSuggestions] = useState<string | null>(null)
  const [message, setMessage] = useState<{type: 'error' | 'ok'; text: string} | null>(null)

  function update<K extends keyof EditableArticle>(key: K, value: EditableArticle[K]) {
    setForm((prev) => ({...prev, [key]: value}))
  }

  function getPlainBody(): string {
    return form.contentHtml
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }

  const selectedTags = useMemo(
    () =>
      form.tagIds
        .map((id) => tags.find((t) => t.id === id))
        .filter((t): t is Option => Boolean(t)),
    [form.tagIds, tags],
  )

  const matchingTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase()
    const unselected = tags.filter((t) => !form.tagIds.includes(t.id))
    if (!q) return unselected.slice(0, 12)
    return unselected
      .filter((t) => (t.title || '').toLowerCase().includes(q))
      .slice(0, 12)
  }, [tags, form.tagIds, tagSearch])

  const exactTagExists = useMemo(() => {
    const q = tagSearch.trim().toLowerCase()
    if (!q) return true
    return tags.some((t) => (t.title || '').trim().toLowerCase() === q)
  }, [tags, tagSearch])

  async function handleAiImprove() {
    const bodyText = getPlainBody()
    if (!bodyText) {
      setMessage({type: 'error', text: 'Isi berita masih kosong — belum ada teks untuk dianalisis AI.'})
      return
    }
    setAiLoading('improve')
    setMessage(null)
    try {
      const res = await fetch('/api/ai/improve', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({title: form.title, excerpt: form.excerpt, bodyText, provider: aiProvider}),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({type: 'error', text: data.message || 'Gagal meminta saran AI.'})
      } else {
        setAiSuggestions(data.suggestions || 'Tidak ada saran tambahan.')
        setMessage({type: 'ok', text: `Saran perbaikan siap (${data.provider || aiProvider}) — lihat panel di kanan.`})
      }
    } catch {
      setMessage({type: 'error', text: 'Tidak dapat menghubungi endpoint AI.'})
    } finally {
      setAiLoading(null)
    }
  }

  async function handleAiTaxonomy() {
    const bodyText = getPlainBody()
    if (!form.title.trim() && !bodyText) {
      setMessage({type: 'error', text: 'Isi judul atau isi berita terlebih dahulu.'})
      return
    }
    setAiLoading('taxonomy')
    setMessage(null)
    try {
      const existingCategories = categories.map((c) => c.title).filter((t): t is string => Boolean(t))
      const existingTags = tags.map((t) => t.title).filter((t): t is string => Boolean(t))
      const res = await fetch('/api/ai/suggest-taxonomy', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: form.title,
          excerpt: form.excerpt,
          bodyText,
          existingCategories,
          existingTags: existingTags.slice(0, 120),
          provider: aiProvider,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({type: 'error', text: data.message || 'Gagal meminta saran kategori/tag.'})
      } else {
        const applied: string[] = []
        if (data.category) {
          const matchedCat = categories.find((c) => c.title === data.category)
          if (matchedCat) {
            update('categoryId', matchedCat.id)
            applied.push(`Kategori: ${matchedCat.title}`)
          }
        }
        if (Array.isArray(data.tags) && data.tags.length > 0) {
          const matchedTagIds = data.tags
            .map((name: string) => tags.find((t) => t.title === name)?.id)
            .filter((id: string | undefined): id is string => Boolean(id))
          if (matchedTagIds.length > 0) {
            const merged = Array.from(new Set([...form.tagIds, ...matchedTagIds]))
            update('tagIds', merged)
            applied.push(`Tag: ${data.tags.join(', ')}`)
          }
        }
        setMessage({
          type: 'ok',
          text:
            applied.length > 0
              ? `Saran ${data.provider || aiProvider} diterapkan (${applied.join(' | ')}).`
              : 'AI tidak menemukan kategori/tag yang cocok dari daftar saat ini.',
        })
      }
    } catch {
      setMessage({type: 'error', text: 'Tidak dapat menghubungi endpoint AI.'})
    } finally {
      setAiLoading(null)
    }
  }

  async function handleAiInsight() {
    if (!form.title.trim()) {
      setMessage({type: 'error', text: 'Judul berita wajib diisi untuk membuat Insight AI.'})
      return
    }
    setAiLoading('insight')
    setMessage(null)
    try {
      const res = await fetch('/api/ai/insight', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: form.title,
          excerpt: form.excerpt,
          bodyText: getPlainBody(),
          provider: aiProvider,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({type: 'error', text: data.message || 'Gagal membuat Insight AI.'})
      } else if (data.insight) {
        update('aiInsight', data.insight)
        setMessage({type: 'ok', text: `Insight AI berhasil dibuat (${data.provider || aiProvider}).`})
      }
    } catch {
      setMessage({type: 'error', text: 'Tidak dapat menghubungi endpoint AI.'})
    } finally {
      setAiLoading(null)
    }
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setMessage(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', {method: 'POST', body: fd})
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({type: 'error', text: data.message || 'Upload gambar gagal.'})
      } else {
        update('mainImageUrl', data.url)
        if (!form.mainImageAlt && form.title) {
          update('mainImageAlt', form.title)
        }
        setMessage({type: 'ok', text: 'Gambar utama berhasil diunggah ke server lokal.'})
      }
    } catch {
      setMessage({type: 'error', text: 'Gagal menghubungi server saat upload.'})
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  async function handleCreateTag(titleInput?: string) {
    const title = (titleInput ?? tagSearch).trim()
    if (!title || creatingTag) return
    setCreatingTag(true)
    try {
      const res = await fetch('/api/admin/tags', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({title}),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.tag) {
        setTags((prev) => (prev.some((t) => t.id === data.tag.id) ? prev : [data.tag, ...prev]))
        if (!form.tagIds.includes(data.tag.id)) {
          update('tagIds', [...form.tagIds, data.tag.id])
        }
        setTagSearch('')
      }
    } finally {
      setCreatingTag(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    const endpoint = isEdit ? `/api/admin/articles/${form.id}` : '/api/admin/articles'
    const method = isEdit ? 'PATCH' : 'POST'

    try {
      const res = await fetch(endpoint, {
        method,
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: form.title,
          slug: form.slug || undefined,
          excerpt: form.excerpt,
          contentHtml: form.contentHtml,
          mainImageUrl: form.mainImageUrl || null,
          mainImageAlt: form.mainImageAlt || null,
          status: form.status,
          isHeadline: form.isHeadline,
          isTrending: form.isTrending,
          aiInsight: form.aiInsight || null,
          videoEmbed: form.videoEmbed || null,
          twitterEmbed: form.twitterEmbed || null,
          metaTitle: form.metaTitle || null,
          metaDescription: form.metaDescription || null,
          noIndex: form.noIndex,
          publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : undefined,
          categoryId: form.categoryId || null,
          authorId: form.authorId || null,
          tagIds: form.tagIds,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({type: 'error', text: data.message || 'Gagal menyimpan artikel.'})
        setSaving(false)
        return
      }
      router.push('/admin')
      router.refresh()
    } catch {
      setMessage({type: 'error', text: 'Gagal menghubungi server.'})
      setSaving(false)
    }
  }

  const activeCategoryName = categories.find((c) => c.id === form.categoryId)?.title || 'Berita'
  const activeAuthorName = authors.find((a) => a.id === form.authorId)?.name || 'Redaksi Dataradio'

  return (
    <>
      <form
        id="article-editor-form"
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start pb-24 lg:pb-0"
      >
        {/* Kolom Utama Naskah */}
        <div className="lg:col-span-8 space-y-5 lg:space-y-6">
          {message && (
            <div
              role="alert"
              className={
                message.type === 'error'
                  ? 'rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3'
                  : 'rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-3'
              }
            >
              {message.text}
            </div>
          )}

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xs">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Judul Berita *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="Tulis judul berita..."
                className="w-full min-h-11 rounded-lg border border-slate-300 px-3.5 py-2.5 text-base sm:text-lg font-bold text-ink focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Slug URL (opsional, otomatis dari judul)
              </label>
              <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden focus-within:border-brand">
                <span className="bg-slate-50 border-r border-slate-200 px-2.5 sm:px-3 py-2.5 text-xs text-slate-500 font-mono shrink-0">
                  /artikel/
                </span>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => update('slug', e.target.value)}
                  placeholder="slug-berita-otomatis"
                  className="flex-1 min-w-0 px-2.5 sm:px-3 py-2.5 text-xs sm:text-sm font-mono focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Ringkasan / Dek
                </label>
                <span className="text-[11px] text-slate-400">{form.excerpt.length}/600</span>
              </div>
              <textarea
                rows={2}
                value={form.excerpt}
                onChange={(e) => update('excerpt', e.target.value)}
                placeholder="Ringkasan singkat 1–2 kalimat untuk beranda dan Google."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Isi Berita
              </label>
              <RichTextEditor
                value={form.contentHtml}
                onChange={(html) => update('contentHtml', html)}
              />
            </div>
          </div>

          {/* SEO & Embed — lipat otomatis di HP agar alur foto/kategori lebih cepat */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-6 shadow-2xs">
            <button
              type="button"
              onClick={() => setSeoOpenMobile((prev) => !prev)}
              className="w-full flex items-center justify-between lg:pointer-events-none cursor-pointer"
            >
              <h2 className="font-serif text-base sm:text-lg font-black text-ink">
                SEO, Insight &amp; Embed <span className="text-xs font-normal text-slate-400">(Opsional)</span>
              </h2>
              <span className="lg:hidden text-xs font-bold text-brand">
                {seoOpenMobile ? 'Tutup ▲' : 'Buka ▼'}
              </span>
            </button>

            <div className={`${seoOpenMobile ? 'block' : 'hidden'} lg:block mt-4 space-y-4`}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-600">Meta Title</label>
                  <span className="text-[11px] text-slate-400">
                    {form.metaTitle.length}/60 ideal
                  </span>
                </div>
                <input
                  type="text"
                  value={form.metaTitle}
                  onChange={(e) => update('metaTitle', e.target.value)}
                  placeholder="Kosongkan untuk pakai judul berita"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Video YouTube URL
                </label>
                <input
                  type="url"
                  value={form.videoEmbed}
                  onChange={(e) => update('videoEmbed', e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-600">Meta Description</label>
                <span className="text-[11px] text-slate-400">
                  {form.metaDescription.length}/160 ideal
                </span>
              </div>
              <textarea
                rows={2}
                value={form.metaDescription}
                onChange={(e) => update('metaDescription', e.target.value)}
                placeholder="Deskripsi singkat yang tampil di hasil pencarian Google."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                AI Insight / Sorotan Ringkas
              </label>
              <textarea
                rows={2}
                value={form.aiInsight}
                onChange={(e) => update('aiInsight', e.target.value)}
                placeholder="Intisari berita 1–2 kalimat untuk seksi Wawasan & Analisis di beranda."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.noIndex}
                onChange={(e) => update('noIndex', e.target.checked)}
                className="rounded border-slate-300"
              />
              Sembunyikan dari mesin pencari (<code>noindex</code>)
            </label>
            </div>
          </div>
        </div>

        {/* Sidebar Kanan */}
        <div className="lg:col-span-4 space-y-5">
          {/* Kartu Publikasi */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-2xs">
            {canPublish ? (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Status Tayang
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      update('status', e.target.value as EditableArticle['status'])
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:border-brand"
                  >
                    <option value="DRAFT">Draft (Belum Tayang)</option>
                    <option value="IN_REVIEW">Review Redaktur</option>
                    <option value="SCHEDULED">Terjadwal (Otomatis Tayang)</option>
                    <option value="PUBLISHED">Published (Tayang di Situs)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Tanggal &amp; Jam Tayang
                    {form.status === 'SCHEDULED' && <span className="text-red-600"> *</span>}
                  </label>
                  <input
                    type="datetime-local"
                    required={form.status === 'SCHEDULED'}
                    value={form.publishedAt}
                    onChange={(e) => update('publishedAt', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:border-brand"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    {form.status === 'SCHEDULED'
                      ? 'Wajib diisi. Berita otomatis tayang pada waktu ini.'
                      : 'Kosongkan untuk memakai waktu saat berita dipublikasikan.'}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isHeadline}
                      onChange={(e) => update('isHeadline', e.target.checked)}
                    />
                    Jadikan Headline Utama Beranda
                  </label>
                  <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isTrending}
                      onChange={(e) => update('isTrending', e.target.checked)}
                    />
                    Tampilkan di Wawasan &amp; Analisis
                  </label>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Catatan Revisi untuk Wartawan
                  </label>
                  <textarea
                    rows={3}
                    value={form.revisionNote}
                    onChange={(e) => update('revisionNote', e.target.value)}
                    placeholder="Opsional: tulis arahan perbaikan jika naskah dikembalikan ke Draft..."
                    maxLength={1500}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-brand"
                  />
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {form.revisionNote.trim() && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-red-800 mb-1">
                      Catatan Revisi Redaktur
                    </p>
                    <p className="text-xs text-red-700 whitespace-pre-line leading-relaxed">
                      {form.revisionNote}
                    </p>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Status Naskah
                  </label>
                  <select
                    value={form.status === 'IN_REVIEW' ? 'IN_REVIEW' : 'DRAFT'}
                    onChange={(e) =>
                      update('status', e.target.value as 'DRAFT' | 'IN_REVIEW')
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold focus:outline-none focus:border-brand"
                  >
                    <option value="DRAFT">Draft (Simpan Sementara)</option>
                    <option value="IN_REVIEW">Ajukan Review Redaktur</option>
                  </select>
                </div>
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3.5">
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Pilih <strong>Ajukan Review Redaktur</strong> jika naskah sudah siap ditinjau
                    dan diterbitkan oleh Redaktur atau Admin.
                  </p>
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col gap-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-brand hover:bg-brand-dark text-white font-bold py-2.5 rounded-lg text-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saving
                  ? 'Menyimpan...'
                  : !canPublish
                    ? form.status === 'IN_REVIEW'
                      ? 'Kirim untuk Review Redaktur'
                      : 'Simpan Draft'
                    : form.status === 'SCHEDULED'
                      ? 'Jadwalkan Berita'
                      : isEdit
                        ? 'Simpan Perubahan'
                        : 'Simpan Berita'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="text-center rounded-lg border border-brand/30 bg-brand/5 hover:bg-brand/10 py-2 text-xs font-bold text-brand transition-colors cursor-pointer"
                >
                  Pratinjau Penuh
                </button>
                <Link
                  href="/admin"
                  className="text-center rounded-lg border border-slate-300 hover:bg-slate-50 py-2 text-xs font-semibold text-slate-700 transition-colors"
                >
                  Batal
                </Link>
              </div>
            </div>
          </div>

          {/* Asisten AI Redaksi */}
          <div className="bg-ink text-white rounded-xl p-5 space-y-3 shadow-2xs">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-light">
                Asisten AI Redaksi
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Membantu penyuntingan, kategori/tag, dan insight tanpa menimpa naskah secara paksa.
              </p>
            </div>

            <div>
              <label
                htmlFor="ai-provider"
                className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1"
              >
                Provider AI
              </label>
              <select
                id="ai-provider"
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as 'auto' | 'gemini' | 'anthropic')}
                className="w-full rounded-lg bg-white/10 border border-white/20 text-white text-xs px-2.5 py-1.5 focus:outline-none focus:border-brand-light"
              >
                <option value="auto" className="text-ink">
                  Otomatis (sesuai API key)
                </option>
                <option value="gemini" className="text-ink">
                  Google Gemini
                </option>
                <option value="anthropic" className="text-ink">
                  Anthropic Claude
                </option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleAiImprove}
                disabled={aiLoading !== null}
                className="w-full rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold py-2 px-3 text-left transition-colors disabled:opacity-50 cursor-pointer"
              >
                {aiLoading === 'improve' ? 'Menganalisis naskah...' : 'Perbaiki Naskah (Saran)'}
              </button>
              <button
                type="button"
                onClick={handleAiTaxonomy}
                disabled={aiLoading !== null}
                className="w-full rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold py-2 px-3 text-left transition-colors disabled:opacity-50 cursor-pointer"
              >
                {aiLoading === 'taxonomy' ? 'Mencari kategori & tag...' : 'Saran Kategori & Tag'}
              </button>
              <button
                type="button"
                onClick={handleAiInsight}
                disabled={aiLoading !== null}
                className="w-full rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold py-2 px-3 text-left transition-colors disabled:opacity-50 cursor-pointer"
              >
                {aiLoading === 'insight' ? 'Membuat insight...' : 'Buat Insight AI'}
              </button>
            </div>

            <EditorialAiTools
              title={form.title}
              slug={form.slug}
              excerpt={form.excerpt}
              contentHtml={form.contentHtml}
              onApplyTitle={(nextTitle) => update('title', nextTitle)}
              onApplySeo={(metaTitle, metaDescription) => {
                setForm((prev) => ({...prev, metaTitle, metaDescription}))
              }}
              onApplyDraft={(draft) => {
                setForm((prev) => ({
                  ...prev,
                  title: draft.title || prev.title,
                  excerpt: draft.excerpt || prev.excerpt,
                  contentHtml: draft.bodyHtml || prev.contentHtml,
                }))
              }}
            />

            {aiSuggestions && (
              <div className="rounded-lg bg-white text-ink p-3 text-xs leading-relaxed whitespace-pre-line">
                <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-slate-200">
                  <strong className="uppercase tracking-wide text-[10px] text-brand">
                    Saran Perbaikan AI
                  </strong>
                  <button
                    type="button"
                    onClick={() => setAiSuggestions(null)}
                    className="text-slate-400 hover:text-ink font-bold cursor-pointer"
                    aria-label="Tutup saran AI"
                  >
                    ×
                  </button>
                </div>
                {aiSuggestions}
              </div>
            )}
          </div>

          {/* Gambar Utama */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Gambar Utama
              </h3>
              <button
                type="button"
                onClick={() => setMediaPickerOpen(true)}
                className="text-[11px] font-bold text-brand hover:underline cursor-pointer"
              >
                Pilih dari Media Library
              </button>
            </div>
            {form.mainImageUrl && (
              <figure>
                <div className="aspect-[16/10] rounded-lg bg-slate-100 overflow-hidden ring-1 ring-black/5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.mainImageUrl}
                    alt={form.mainImageAlt || form.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {form.mainImageAlt.trim() && (
                  <figcaption className="mt-1.5 text-[11px] text-slate-500 leading-snug">
                    {form.mainImageAlt.trim()}
                  </figcaption>
                )}
              </figure>
            )}
            <label className="w-full min-h-11 rounded-lg border-2 border-dashed border-brand/35 bg-brand/5 hover:bg-brand/10 text-brand text-xs font-bold flex items-center justify-center gap-2 px-3 cursor-pointer transition-colors">
              <span>{uploading ? 'Mengunggah foto...' : '+ Pilih / Ambil Foto Utama'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleUploadImage}
                disabled={uploading}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={form.mainImageUrl}
              onChange={(e) => update('mainImageUrl', e.target.value)}
              placeholder="Atau tempel URL gambar (/uploads/...)"
              className="w-full min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-brand"
            />
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Keterangan / Caption Gambar
                </label>
                {form.mainImageUrl.startsWith('/uploads/') && (
                  <button
                    type="button"
                    disabled={aiLoading !== null}
                    onClick={async () => {
                      setAiLoading('caption')
                      setMessage(null)
                      try {
                        const res = await fetch('/api/ai/image-caption', {
                          method: 'POST',
                          headers: {'Content-Type': 'application/json'},
                          body: JSON.stringify({
                            imageUrl: form.mainImageUrl,
                            title: form.title,
                            provider: aiProvider,
                          }),
                        })
                        const data = await res.json()
                        if (!res.ok) {
                          setMessage({type: 'error', text: data.message || 'Gagal membuat caption AI.'})
                          return
                        }
                        const generated = data.caption || data.alt || ''
                        if (generated) {
                          update('mainImageAlt', generated)
                          setMessage({type: 'ok', text: `Keterangan gambar dibuat dengan AI (${data.provider}).`})
                        }
                      } catch {
                        setMessage({type: 'error', text: 'Gagal menghubungi server AI untuk caption gambar.'})
                      } finally {
                        setAiLoading(null)
                      }
                    }}
                    className="text-[11px] font-bold text-brand hover:underline disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {aiLoading === 'caption' ? 'Menganalisis foto...' : 'Buat Caption AI'}
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                value={form.mainImageAlt}
                onChange={(e) => update('mainImageAlt', e.target.value)}
                placeholder="Contoh: Suasana kegiatan di Depok (Foto: Tim Dataradio.id)"
                maxLength={220}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          {/* Kategori, Penulis & Tag Picker dengan Pencarian */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-4 shadow-2xs">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Kategori
              </label>
              <select
                value={form.categoryId}
                onChange={(e) => update('categoryId', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand"
              >
                <option value="">— Tanpa Kategori —</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Penulis / Wartawan
              </label>
              <select
                value={lockedAuthorId || form.authorId}
                disabled={Boolean(lockedAuthorId)}
                onChange={(e) => update('authorId', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-brand disabled:bg-slate-100 disabled:text-slate-600"
              >
                <option value="">— Tanpa Penulis —</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              {lockedAuthorId && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Otomatis tertaut ke profil penulis akun Anda.
                </p>
              )}
            </div>

            {/* Pemilih Tag dengan pencarian — aman untuk ribuan tag */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Tag ({selectedTags.length} dipilih)
                </label>
                <span className="text-[11px] text-slate-400">
                  {tags.length.toLocaleString('id-ID')} tersedia
                </span>
              </div>

              {/* Tag terpilih */}
              {selectedTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {selectedTags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center gap-1 rounded-full bg-brand text-white text-xs font-semibold px-2.5 py-1"
                    >
                      #{tag.title}
                      <button
                        type="button"
                        onClick={() =>
                          update(
                            'tagIds',
                            form.tagIds.filter((id) => id !== tag.id),
                          )
                        }
                        aria-label={`Hapus tag ${tag.title}`}
                        className="hover:text-blue-200 font-bold ml-0.5 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Kotak cari / buat tag baru */}
              <div className="flex gap-2 mb-2.5">
                <input
                  type="text"
                  value={tagSearch}
                  onChange={(e) => setTagSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      if (matchingTags.length === 1 && !tagSearch.trim()) return
                      if (!exactTagExists && tagSearch.trim()) {
                        handleCreateTag()
                      } else if (matchingTags[0]) {
                        update('tagIds', [...form.tagIds, matchingTags[0].id])
                        setTagSearch('')
                      }
                    }
                  }}
                  placeholder="Cari tag atau ketik tag baru..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
                />
                {tagSearch.trim() && !exactTagExists && (
                  <button
                    type="button"
                    disabled={creatingTag}
                    onClick={() => handleCreateTag()}
                    className="bg-ink hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {creatingTag ? '...' : '+ Buat'}
                  </button>
                )}
              </div>

              {/* Daftar saran tag maksimal 12 item — tombol nyaman disentuh */}
              <div className="flex flex-wrap gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                {matchingTags.length === 0 ? (
                  <p className="text-xs text-slate-400 px-1 py-0.5">
                    {tagSearch.trim()
                      ? `Tag "${tagSearch.trim()}" belum ada — klik "+ Buat" untuk menambahkannya.`
                      : 'Semua tag yang ditampilkan sudah dipilih.'}
                  </p>
                ) : (
                  matchingTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => {
                        update('tagIds', [...form.tagIds, tag.id])
                        setTagSearch('')
                      }}
                      className="min-h-9 text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-brand hover:text-brand transition-colors cursor-pointer"
                    >
                      + #{tag.title}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Sticky Bottom Action Bar khusus Mobile/Tablet (< lg) — tombol Simpan selalu di jangkauan jempol */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(11,18,32,0.08)]">
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          {canPublish ? (
            <select
              aria-label="Status berita"
              value={form.status}
              onChange={(e) =>
                update('status', e.target.value as EditableArticle['status'])
              }
              className="min-h-11 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-ink focus:outline-none focus:border-brand shrink-0"
            >
              <option value="DRAFT">Draft</option>
              <option value="IN_REVIEW">Review</option>
              <option value="SCHEDULED">Terjadwal</option>
              <option value="PUBLISHED">Tayang</option>
            </select>
          ) : (
            <select
              aria-label="Status naskah"
              value={form.status === 'IN_REVIEW' ? 'IN_REVIEW' : 'DRAFT'}
              onChange={(e) =>
                update('status', e.target.value as 'DRAFT' | 'IN_REVIEW')
              }
              className="min-h-11 rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-xs font-bold text-amber-800 focus:outline-none focus:border-brand shrink-0"
            >
              <option value="DRAFT">Draft</option>
              <option value="IN_REVIEW">Review</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold shrink-0 cursor-pointer"
          >
            Pratinjau
          </button>

          <button
            type="submit"
            form="article-editor-form"
            disabled={saving}
            className="flex-1 min-h-11 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-bold px-4 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving
              ? 'Menyimpan...'
              : !canPublish
                ? form.status === 'IN_REVIEW'
                  ? 'Kirim Review'
                  : 'Simpan Draft'
                : form.status === 'SCHEDULED'
                  ? 'Jadwalkan'
                  : isEdit
                    ? 'Simpan'
                    : form.status === 'PUBLISHED'
                      ? 'Terbitkan'
                      : 'Simpan Berita'}
          </button>
        </div>
      </div>

      {/* Modal Pratinjau Penuh Berita */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-3.5 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand">
                Pratinjau Artikel Redaksi
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="text-xs font-bold text-slate-600 hover:text-ink px-3 py-1 rounded-md border border-slate-200 cursor-pointer"
              >
                Tutup ✕
              </button>
            </div>

            <article className="p-6 sm:p-8">
              <span className="inline-block bg-brand text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-sm mb-3">
                {activeCategoryName}
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-black leading-tight text-ink">
                {form.title || '(Judul berita belum diisi)'}
              </h1>
              {form.excerpt && (
                <p className="mt-3 text-base text-slate-600 leading-relaxed">{form.excerpt}</p>
              )}
              <p className="mt-3 text-xs text-slate-500 pb-4 border-b border-slate-200">
                Oleh <strong className="text-slate-700">{activeAuthorName}</strong> ·{' '}
                {form.publishedAt
                  ? new Date(form.publishedAt).toLocaleString('id-ID')
                  : 'Waktu tayang otomatis'}
              </p>

              {form.mainImageUrl && (
                <figure className="my-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.mainImageUrl}
                    alt={form.mainImageAlt || form.title}
                    className="w-full rounded-xl object-cover max-h-[420px]"
                  />
                  {form.mainImageAlt && (
                    <figcaption className="text-xs text-slate-500 mt-2">
                      {form.mainImageAlt}
                    </figcaption>
                  )}
                </figure>
              )}

              <div
                className="prose prose-slate max-w-none"
                dangerouslySetInnerHTML={{
                  __html: sanitizeArticleHtml(
                    form.contentHtml || '<p class="text-slate-400">(Isi berita masih kosong)</p>',
                  ),
                }}
              />
            </article>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(media) => {
          update('mainImageUrl', media.url)
          const label = media.caption || media.alt
          if (label) {
            update('mainImageAlt', label)
          }
        }}
      />
    </>
  )
}
