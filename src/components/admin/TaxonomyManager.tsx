'use client'

import {useMemo, useState} from 'react'
import {useRouter} from 'next/navigation'

type Cat = {id: string; title: string; slug: string; sortOrder: number; _count: {articles: number}}
type Tag = {id: string; title: string; slug: string; _count: {articles: number}}
type Breaking = {id: string; text: string; article: {title: string; slug: string} | null}
type ArticleOpt = {id: string; title: string}

const TAG_PAGE_SIZE = 60

export default function TaxonomyManager({
  categories,
  tags,
  breakingItems,
  articles,
}: {
  categories: Cat[]
  tags: Tag[]
  breakingItems: Breaking[]
  articles: ArticleOpt[]
}) {
  const router = useRouter()
  const [catTitle, setCatTitle] = useState('')
  const [catSortOrder, setCatSortOrder] = useState('0')
  const [catQuery, setCatQuery] = useState('')
  const [savingCatId, setSavingCatId] = useState<string | null>(null)
  const [sortDrafts, setSortDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(categories.map((c) => [c.id, String(c.sortOrder)])),
  )

  const [tagTitle, setTagTitle] = useState('')
  const [tagQuery, setTagQuery] = useState('')
  const [visibleTagCount, setVisibleTagCount] = useState(TAG_PAGE_SIZE)

  const [breakingText, setBreakingText] = useState('')
  const [breakingArticleId, setBreakingArticleId] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const sortedCategories = useMemo(() => {
    const q = catQuery.trim().toLowerCase()
    return categories
      .filter((c) => !q || c.title.toLowerCase().includes(q) || c.slug.includes(q))
      .sort((a, b) => {
        const ap = a.sortOrder > 0
        const bp = b.sortOrder > 0
        if (ap && bp) return a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)
        if (ap) return -1
        if (bp) return 1
        return b._count.articles - a._count.articles || a.title.localeCompare(b.title)
      })
  }, [categories, catQuery])

  const filteredTags = useMemo(() => {
    const q = tagQuery.trim().toLowerCase()
    const list = q
      ? tags.filter((t) => t.title.toLowerCase().includes(q) || t.slug.includes(q))
      : tags
    return [...list].sort((a, b) => b._count.articles - a._count.articles || a.title.localeCompare(b.title))
  }, [tags, tagQuery])

  async function addCategory(e: React.FormEvent) {
    e.preventDefault()
    if (!catTitle.trim()) return
    const sortOrder = Math.max(0, Number.parseInt(catSortOrder, 10) || 0)
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({title: catTitle, sortOrder}),
    })
    if (res.ok) {
      setCatTitle('')
      setCatSortOrder('0')
      setNotice('Kategori baru ditambahkan.')
      router.refresh()
    }
  }

  async function updateCategoryOrder(id: string) {
    const val = Math.max(0, Number.parseInt(sortDrafts[id] || '0', 10) || 0)
    setSavingCatId(id)
    const res = await fetch('/api/admin/categories', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({id, sortOrder: val}),
    })
    setSavingCatId(null)
    if (res.ok) {
      setNotice('Urutan kategori navbar diperbarui.')
      router.refresh()
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm('Hapus kategori ini? Artikel di dalamnya tidak ikut terhapus.')) return
    await fetch(`/api/admin/categories?id=${id}`, {method: 'DELETE'})
    router.refresh()
  }

  async function addTag(e: React.FormEvent) {
    e.preventDefault()
    if (!tagTitle.trim()) return
    const res = await fetch('/api/admin/tags', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({title: tagTitle}),
    })
    if (res.ok) {
      setTagTitle('')
      setNotice('Tag baru ditambahkan.')
      router.refresh()
    }
  }

  async function deleteTag(id: string) {
    await fetch(`/api/admin/tags?id=${id}`, {method: 'DELETE'})
    router.refresh()
  }

  async function addBreaking(e: React.FormEvent) {
    e.preventDefault()
    if (!breakingText.trim()) return
    const res = await fetch('/api/admin/breaking', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text: breakingText, articleId: breakingArticleId || null}),
    })
    if (res.ok) {
      setBreakingText('')
      setBreakingArticleId('')
      setNotice('Item Breaking News ditambahkan.')
      router.refresh()
    }
  }

  async function deleteBreaking(id: string) {
    await fetch(`/api/admin/breaking?id=${id}`, {method: 'DELETE'})
    router.refresh()
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 font-bold hover:underline text-xs cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kategori + sortOrder */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-2xs">
          <div className="mb-4">
            <h2 className="font-serif text-xl font-black text-ink">
              Kategori ({categories.length})
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Set <strong>Urutan &gt; 0</strong> (mis. 1–7) untuk menaruh kategori di menu utama
              navbar atas. Nilai <code>0</code> masuk dropdown &ldquo;Lainnya&rdquo; jika punya
              artikel tayang.
            </p>
          </div>

          <form onSubmit={addCategory} className="flex flex-wrap gap-2 mb-3">
            <input
              type="text"
              value={catTitle}
              onChange={(e) => setCatTitle(e.target.value)}
              placeholder="Nama kategori baru..."
              className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
            <input
              type="number"
              min={0}
              max={99}
              value={catSortOrder}
              onChange={(e) => setCatSortOrder(e.target.value)}
              title="Urutan navbar (1-7 untuk menu utama, 0 untuk otomatis)"
              className="w-20 rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-center focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              className="bg-brand hover:bg-brand-dark text-white px-4 py-2 rounded-lg text-sm font-bold cursor-pointer"
            >
              Tambah
            </button>
          </form>

          <input
            type="search"
            value={catQuery}
            onChange={(e) => setCatQuery(e.target.value)}
            placeholder="Cari kategori..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs mb-3 focus:outline-none focus:bg-white focus:border-brand"
          />

          <ul className="divide-y divide-slate-100 text-sm max-h-[420px] overflow-y-auto pr-1">
            {sortedCategories.map((cat) => (
              <li key={cat.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink truncate">{cat.title}</span>
                    {cat.sortOrder > 0 && (
                      <span className="text-[10px] font-bold uppercase bg-brand/10 text-brand px-1.5 py-0.5 rounded-sm shrink-0">
                        Menu #{cat.sortOrder}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    /{cat.slug} · {cat._count.articles} berita
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min={0}
                    max={99}
                    aria-label={`Urutan ${cat.title}`}
                    value={sortDrafts[cat.id] ?? String(cat.sortOrder)}
                    onChange={(e) =>
                      setSortDrafts((prev) => ({...prev, [cat.id]: e.target.value}))
                    }
                    className="w-14 rounded-md border border-slate-300 px-2 py-1 text-xs text-center focus:outline-none focus:border-brand"
                  />
                  <button
                    type="button"
                    disabled={savingCatId === cat.id}
                    onClick={() => updateCategoryOrder(cat.id)}
                    className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 hover:bg-brand hover:text-white text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {savingCatId === cat.id ? '...' : 'Simpan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="text-xs font-semibold text-red-600 hover:underline px-1 cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Breaking News */}
        <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-2xs">
          <div className="mb-4">
            <h2 className="font-serif text-xl font-black text-ink">Breaking News Ticker</h2>
            <p className="text-xs text-slate-500 mt-1">
              Tampil di pita gelap paling atas pada seluruh halaman publik Dataradio.id.
            </p>
          </div>
          <form onSubmit={addBreaking} className="space-y-2.5 mb-4">
            <input
              type="text"
              value={breakingText}
              onChange={(e) => setBreakingText(e.target.value)}
              placeholder="Teks singkat breaking news..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
            />
            <div className="flex gap-2">
              <select
                value={breakingArticleId}
                onChange={(e) => setBreakingArticleId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:border-brand"
              >
                <option value="">— Tanpa tautan artikel —</option>
                {articles.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="bg-brand hover:bg-brand-dark text-white px-4 py-2 rounded-lg text-sm font-bold shrink-0 cursor-pointer"
              >
                Tambah
              </button>
            </div>
          </form>
          <ul className="divide-y divide-slate-100 text-sm">
            {breakingItems.length === 0 ? (
              <li className="py-6 text-center text-xs text-slate-400">
                Belum ada item Breaking News aktif.
              </li>
            ) : (
              breakingItems.map((item) => (
                <li key={item.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{item.text}</p>
                    {item.article && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        → /artikel/{item.article.slug}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteBreaking(item.id)}
                    className="text-xs font-semibold text-red-600 hover:underline shrink-0 cursor-pointer"
                  >
                    Hapus
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Tag dengan pencarian + tombol muat bertahap (aman untuk 1.200+ tag) */}
        <section className="lg:col-span-2 bg-white border border-slate-200/90 rounded-xl p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-serif text-xl font-black text-ink">
                Tag ({tags.length.toLocaleString('id-ID')})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Diurutkan dari tag terbanyak digunakan. Gunakan kotak cari untuk menemukan tag tertentu.
              </p>
            </div>
            <form onSubmit={addTag} className="flex gap-2 w-full sm:w-auto">
              <input
                type="text"
                value={tagTitle}
                onChange={(e) => setTagTitle(e.target.value)}
                placeholder="Tambah tag baru..."
                className="flex-1 sm:w-56 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:border-brand"
              />
              <button
                type="submit"
                className="bg-ink hover:bg-slate-800 text-white px-4 py-1.5 rounded-lg text-sm font-bold cursor-pointer"
              >
                Tambah
              </button>
            </form>
          </div>

          <input
            type="search"
            value={tagQuery}
            onChange={(e) => {
              setTagQuery(e.target.value)
              setVisibleTagCount(TAG_PAGE_SIZE)
            }}
            placeholder="Cari dari ribuan tag (misal: depok, sawangan, dprd)..."
            className="w-full max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm mb-4 focus:outline-none focus:bg-white focus:border-brand"
          />

          <div className="flex flex-wrap gap-2">
            {filteredTags.slice(0, visibleTagCount).map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200/80 rounded-full px-3 py-1 text-xs font-medium text-slate-700"
              >
                #{tag.title}{' '}
                <span className="text-slate-400">({tag._count.articles})</span>
                <button
                  type="button"
                  onClick={() => deleteTag(tag.id)}
                  className="text-slate-400 hover:text-red-600 font-bold ml-0.5 cursor-pointer"
                  aria-label={`Hapus tag ${tag.title}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          {filteredTags.length > visibleTagCount && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Menampilkan {visibleTagCount} dari {filteredTags.length.toLocaleString('id-ID')} tag
              </span>
              <button
                type="button"
                onClick={() => setVisibleTagCount((c) => c + TAG_PAGE_SIZE)}
                className="font-semibold text-brand hover:underline cursor-pointer"
              >
                Muat {TAG_PAGE_SIZE} tag lagi →
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
