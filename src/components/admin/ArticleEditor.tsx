'use client'

import {useState} from 'react'
import {useRouter} from 'next/navigation'
import Link from 'next/link'

type Option = {id: string; title?: string; name?: string}

export type EditableArticle = {
  id?: string
  title: string
  slug: string
  excerpt: string
  contentHtml: string
  mainImageUrl: string
  mainImageAlt: string
  status: 'DRAFT' | 'PUBLISHED'
  isHeadline: boolean
  isTrending: boolean
  aiInsight: string
  videoEmbed: string
  twitterEmbed: string
  metaTitle: string
  metaDescription: string
  noIndex: boolean
  categoryId: string
  authorId: string
  tagIds: string[]
}

export default function ArticleEditor({
  initial,
  categories,
  authors,
  initialTags,
}: {
  initial?: Partial<EditableArticle>
  categories: Option[]
  authors: Option[]
  initialTags: Option[]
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
    isHeadline: initial?.isHeadline ?? false,
    isTrending: initial?.isTrending ?? false,
    aiInsight: initial?.aiInsight || '',
    videoEmbed: initial?.videoEmbed || '',
    twitterEmbed: initial?.twitterEmbed || '',
    metaTitle: initial?.metaTitle || '',
    metaDescription: initial?.metaDescription || '',
    noIndex: initial?.noIndex ?? false,
    categoryId: initial?.categoryId || categories[0]?.id || '',
    authorId: initial?.authorId || authors[0]?.id || '',
    tagIds: initial?.tagIds || [],
  })

  const [tags, setTags] = useState<Option[]>(initialTags)
  const [newTag, setNewTag] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState<'improve' | 'taxonomy' | 'insight' | null>(null)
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
          existingTags,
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

  function insertTagSnippet(snippet: string) {
    update('contentHtml', `${form.contentHtml}${form.contentHtml ? '\n' : ''}${snippet}`)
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
        setMessage({type: 'ok', text: 'Gambar berhasil diunggah ke server lokal.'})
      }
    } catch {
      setMessage({type: 'error', text: 'Gagal menghubungi server saat upload.'})
    } finally {
      setUploading(false)
    }
  }

  async function handleAddTag() {
    const title = newTag.trim()
    if (!title) return
    const res = await fetch('/api/admin/tags', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({title}),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.tag) {
      setTags((prev) => (prev.some((t) => t.id === data.tag.id) ? prev : [...prev, data.tag]))
      if (!form.tagIds.includes(data.tag.id)) {
        update('tagIds', [...form.tagIds, data.tag.id])
      }
      setNewTag('')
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

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Kolom Utama */}
      <div className="lg:col-span-8 space-y-5">
        {message && (
          <div
            role="alert"
            className={
              message.type === 'error'
                ? 'bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3'
                : 'bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3'
            }
          >
            {message.text}
          </div>
        )}

        <div className="bg-white border border-gray-200 p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold mb-1">Judul Berita *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="Contoh: Pemkot Depok Percepat Perbaikan Jalan Utama"
              className="w-full border border-gray-300 px-3 py-2.5 text-base font-semibold focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Slug URL (kosongkan untuk otomatis dari judul)
            </label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => update('slug', e.target.value)}
              placeholder="pemkot-depok-percepat-perbaikan-jalan-utama"
              className="w-full border border-gray-300 px-3 py-2 text-sm font-mono focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">Ringkasan / Dek</label>
            <textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => update('excerpt', e.target.value)}
              placeholder="Ringkasan singkat 1–2 kalimat untuk beranda dan Google."
              className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="block text-sm font-bold">Isi Berita (HTML)</label>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => insertTagSnippet('<p>Paragraf baru...</p>')}
                  className="px-2 py-1 border border-gray-300 hover:bg-gray-100"
                >
                  + P
                </button>
                <button
                  type="button"
                  onClick={() => insertTagSnippet('<h2>Subjudul</h2>')}
                  className="px-2 py-1 border border-gray-300 hover:bg-gray-100"
                >
                  + H2
                </button>
                <button
                  type="button"
                  onClick={() => insertTagSnippet('<blockquote>Kutipan penting...</blockquote>')}
                  className="px-2 py-1 border border-gray-300 hover:bg-gray-100"
                >
                  + Quote
                </button>
                <button
                  type="button"
                  onClick={() => insertTagSnippet('<ul>\n  <li>Poin 1</li>\n  <li>Poin 2</li>\n</ul>')}
                  className="px-2 py-1 border border-gray-300 hover:bg-gray-100"
                >
                  + List
                </button>
              </div>
            </div>
            <textarea
              rows={16}
              value={form.contentHtml}
              onChange={(e) => update('contentHtml', e.target.value)}
              placeholder="<p>Tulis isi berita di sini...</p>"
              className="w-full border border-gray-300 px-3 py-2.5 text-sm font-mono leading-relaxed focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        {/* SEO & Embed */}
        <div className="bg-white border border-gray-200 p-6 space-y-4">
          <h2 className="font-serif text-lg font-black">SEO &amp; Embed</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Meta Title</label>
              <input
                type="text"
                value={form.metaTitle}
                onChange={(e) => update('metaTitle', e.target.value)}
                className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Video YouTube URL</label>
              <input
                type="url"
                value={form.videoEmbed}
                onChange={(e) => update('videoEmbed', e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Meta Description</label>
            <textarea
              rows={2}
              value={form.metaDescription}
              onChange={(e) => update('metaDescription', e.target.value)}
              className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">AI Insight / Sorotan Ringkas</label>
            <textarea
              rows={2}
              value={form.aiInsight}
              onChange={(e) => update('aiInsight', e.target.value)}
              placeholder="Intisari berita untuk seksi Trending Insights di beranda."
              className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.noIndex}
              onChange={(e) => update('noIndex', e.target.checked)}
            />
            Sembunyikan dari Google (`noindex`)
          </label>
        </div>
      </div>

      {/* Sidebar Kanan */}
      <div className="lg:col-span-4 space-y-5">
        <div className="bg-white border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-gray-600 mb-1">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => update('status', e.target.value as 'DRAFT' | 'PUBLISHED')}
              className="w-full border border-gray-300 px-3 py-2 text-sm font-semibold focus:outline-none focus:border-brand"
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published (Tayang)</option>
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.isHeadline}
                onChange={(e) => update('isHeadline', e.target.checked)}
              />
              Jadikan Headline Utama
            </label>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.isTrending}
                onChange={(e) => update('isTrending', e.target.checked)}
              />
              Tampilkan di Trending Insights
            </label>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-brand hover:bg-brand-dark text-white font-bold py-2.5 text-sm transition-colors disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Berita'}
            </button>
            <Link
              href="/admin"
              className="w-full text-center border border-gray-300 hover:bg-gray-50 py-2 text-sm font-semibold text-gray-700"
            >
              Batal
            </Link>
          </div>
        </div>

        {/* Asisten AI Redaksi */}
        <div className="bg-ink text-white p-5 space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-light">
              ✨ Asisten AI Redaksi
            </h3>
            <p className="text-xs text-gray-300 mt-1">
              Membantu penyuntingan, kategori/tag, dan insight tanpa menimpa naskah secara paksa.
            </p>
          </div>

          <div>
            <label htmlFor="ai-provider" className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
              Provider AI
            </label>
            <select
              id="ai-provider"
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value as 'auto' | 'gemini' | 'anthropic')}
              className="w-full bg-white/10 border border-white/20 text-white text-xs px-2.5 py-1.5 focus:outline-none focus:border-brand-light"
            >
              <option value="auto" className="text-ink">Otomatis (sesuai API key)</option>
              <option value="gemini" className="text-ink">Google Gemini</option>
              <option value="anthropic" className="text-ink">Anthropic Claude</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleAiImprove}
              disabled={aiLoading !== null}
              className="w-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold py-2 px-3 text-left transition-colors disabled:opacity-50"
            >
              {aiLoading === 'improve' ? 'Menganalisis naskah...' : '✨ Perbaiki Naskah (Saran)'}
            </button>
            <button
              type="button"
              onClick={handleAiTaxonomy}
              disabled={aiLoading !== null}
              className="w-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold py-2 px-3 text-left transition-colors disabled:opacity-50"
            >
              {aiLoading === 'taxonomy' ? 'Mencari kategori & tag...' : '🏷 Saran Kategori & Tag'}
            </button>
            <button
              type="button"
              onClick={handleAiInsight}
              disabled={aiLoading !== null}
              className="w-full bg-brand hover:bg-brand-dark text-white text-xs font-semibold py-2 px-3 text-left transition-colors disabled:opacity-50"
            >
              {aiLoading === 'insight' ? 'Membuat insight...' : '💡 Buat Insight AI'}
            </button>
          </div>

          {aiSuggestions && (
            <div className="bg-white text-ink p-3 text-xs leading-relaxed whitespace-pre-line">
              <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-gray-200">
                <strong className="uppercase tracking-wide text-[10px] text-brand">
                  Saran Perbaikan AI
                </strong>
                <button
                  type="button"
                  onClick={() => setAiSuggestions(null)}
                  className="text-gray-400 hover:text-ink font-bold"
                  aria-label="Tutup saran AI"
                >
                  ×
                </button>
              </div>
              {aiSuggestions}
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-600">
            Gambar Utama
          </h3>
          {form.mainImageUrl && (
            <div className="aspect-[16/10] bg-gray-100 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={form.mainImageUrl}
                alt={form.mainImageAlt || form.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleUploadImage}
            disabled={uploading}
            className="block w-full text-xs text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:border-0 file:bg-brand file:text-white file:font-semibold hover:file:bg-brand-dark"
          />
          {uploading && <p className="text-xs text-gray-500">Mengunggah gambar...</p>}
          <input
            type="text"
            value={form.mainImageUrl}
            onChange={(e) => update('mainImageUrl', e.target.value)}
            placeholder="Atau tempel URL gambar (/uploads/... atau https://...)"
            className="w-full border border-gray-300 px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
          />
          <input
            type="text"
            value={form.mainImageAlt}
            onChange={(e) => update('mainImageAlt', e.target.value)}
            placeholder="Alt text gambar (bagus untuk SEO)"
            className="w-full border border-gray-300 px-3 py-1.5 text-xs focus:outline-none focus:border-brand"
          />
        </div>

        <div className="bg-white border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-gray-600 mb-1">
              Kategori
            </label>
            <select
              value={form.categoryId}
              onChange={(e) => update('categoryId', e.target.value)}
              className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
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
            <label className="block text-xs font-bold uppercase tracking-wide text-gray-600 mb-1">
              Penulis
            </label>
            <select
              value={form.authorId}
              onChange={(e) => update('authorId', e.target.value)}
              className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
            >
              <option value="">— Tanpa Penulis —</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-gray-600 mb-2">
              Tag
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {tags.map((tag) => {
                const checked = form.tagIds.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() =>
                      update(
                        'tagIds',
                        checked
                          ? form.tagIds.filter((id) => id !== tag.id)
                          : [...form.tagIds, tag.id],
                      )
                    }
                    className={
                      checked
                        ? 'text-xs px-2.5 py-1 bg-brand text-white font-semibold'
                        : 'text-xs px-2.5 py-1 bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }
                  >
                    #{tag.title}
                  </button>
                )
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddTag()
                  }
                }}
                placeholder="Tambah tag baru..."
                className="flex-1 border border-gray-300 px-2.5 py-1.5 text-xs focus:outline-none focus:border-brand"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="bg-ink text-white px-3 py-1.5 text-xs font-semibold"
              >
                Tambah
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
