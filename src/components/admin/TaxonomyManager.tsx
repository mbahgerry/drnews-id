'use client'

import {useState} from 'react'
import {useRouter} from 'next/navigation'

type Cat = {id: string; title: string; slug: string; sortOrder: number; _count: {articles: number}}
type Tag = {id: string; title: string; slug: string; _count: {articles: number}}
type Breaking = {id: string; text: string; article: {title: string; slug: string} | null}
type ArticleOpt = {id: string; title: string}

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
  const [tagTitle, setTagTitle] = useState('')
  const [breakingText, setBreakingText] = useState('')
  const [breakingArticleId, setBreakingArticleId] = useState('')

  async function addCategory(e: React.FormEvent) {
    e.preventDefault()
    if (!catTitle.trim()) return
    await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({title: catTitle}),
    })
    setCatTitle('')
    router.refresh()
  }

  async function deleteCategory(id: string) {
    if (!confirm('Hapus kategori ini? Artikel di dalamnya tidak ikut terhapus.')) return
    await fetch(`/api/admin/categories?id=${id}`, {method: 'DELETE'})
    router.refresh()
  }

  async function addTag(e: React.FormEvent) {
    e.preventDefault()
    if (!tagTitle.trim()) return
    await fetch('/api/admin/tags', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({title: tagTitle}),
    })
    setTagTitle('')
    router.refresh()
  }

  async function deleteTag(id: string) {
    await fetch(`/api/admin/tags?id=${id}`, {method: 'DELETE'})
    router.refresh()
  }

  async function addBreaking(e: React.FormEvent) {
    e.preventDefault()
    if (!breakingText.trim()) return
    await fetch('/api/admin/breaking', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text: breakingText, articleId: breakingArticleId || null}),
    })
    setBreakingText('')
    setBreakingArticleId('')
    router.refresh()
  }

  async function deleteBreaking(id: string) {
    await fetch(`/api/admin/breaking?id=${id}`, {method: 'DELETE'})
    router.refresh()
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Kategori */}
      <section className="bg-white border border-gray-200 p-6">
        <h2 className="font-serif text-xl font-black mb-4">Kategori</h2>
        <form onSubmit={addCategory} className="flex gap-2 mb-4">
          <input
            type="text"
            value={catTitle}
            onChange={(e) => setCatTitle(e.target.value)}
            placeholder="Nama kategori baru..."
            className="flex-1 border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
          />
          <button type="submit" className="bg-brand text-white px-4 py-2 text-sm font-bold">
            Tambah
          </button>
        </form>
        <ul className="divide-y divide-gray-100 text-sm">
          {categories.map((cat) => (
            <li key={cat.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <span className="font-semibold">{cat.title}</span>
                <span className="text-xs text-gray-400 ml-2">/{cat.slug}</span>
                <span className="text-xs text-gray-500 ml-2">({cat._count.articles} berita)</span>
              </div>
              <button
                type="button"
                onClick={() => deleteCategory(cat.id)}
                className="text-xs text-red-600 hover:underline"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Breaking News */}
      <section className="bg-white border border-gray-200 p-6">
        <h2 className="font-serif text-xl font-black mb-4">Breaking News Ticker</h2>
        <form onSubmit={addBreaking} className="space-y-2 mb-4">
          <input
            type="text"
            value={breakingText}
            onChange={(e) => setBreakingText(e.target.value)}
            placeholder="Teks singkat breaking news..."
            className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
          />
          <div className="flex gap-2">
            <select
              value={breakingArticleId}
              onChange={(e) => setBreakingArticleId(e.target.value)}
              className="flex-1 border border-gray-300 px-3 py-2 text-xs focus:outline-none focus:border-brand"
            >
              <option value="">— Tanpa tautan artikel —</option>
              {articles.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
            <button type="submit" className="bg-brand text-white px-4 py-2 text-sm font-bold shrink-0">
              Tambah
            </button>
          </div>
        </form>
        <ul className="divide-y divide-gray-100 text-sm">
          {breakingItems.map((item) => (
            <li key={item.id} className="py-2.5 flex items-start justify-between gap-4">
              <div>
                <p className="font-medium">{item.text}</p>
                {item.article && (
                  <p className="text-xs text-gray-500">→ /artikel/{item.article.slug}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => deleteBreaking(item.id)}
                className="text-xs text-red-600 hover:underline shrink-0"
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Tag */}
      <section className="lg:col-span-2 bg-white border border-gray-200 p-6">
        <h2 className="font-serif text-xl font-black mb-4">Tag</h2>
        <form onSubmit={addTag} className="flex gap-2 max-w-md mb-4">
          <input
            type="text"
            value={tagTitle}
            onChange={(e) => setTagTitle(e.target.value)}
            placeholder="Tambah tag baru..."
            className="flex-1 border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-brand"
          />
          <button type="submit" className="bg-ink text-white px-4 py-2 text-sm font-bold">
            Tambah
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-2 bg-gray-100 px-3 py-1 text-xs font-medium"
            >
              #{tag.title} <span className="text-gray-400">({tag._count.articles})</span>
              <button
                type="button"
                onClick={() => deleteTag(tag.id)}
                className="text-red-500 hover:text-red-700 font-bold"
                aria-label={`Hapus tag ${tag.title}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </section>
    </div>
  )
}
