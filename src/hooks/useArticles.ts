'use client'

import {useEffect, useState} from 'react'
import {client} from '@/lib/sanity'
import type {ArticleCard} from '@/types'

// Hook untuk kasus CLIENT-SIDE fetching (misal: tombol "Muat Lebih Banyak" tanpa
// reload halaman, infinite scroll, dll). Kebanyakan halaman kita sekarang pakai
// Server Component (fetch langsung di page.tsx), jadi hook ini BELUM dipakai di
// mana pun -- disiapkan untuk fitur interaktif client-side yang mungkin ditambah nanti.
export function useArticles(query: string, params: Record<string, unknown> = {}) {
  const [articles, setArticles] = useState<ArticleCard[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    client.fetch<ArticleCard[]>(query, params).then((data) => {
      if (!cancelled) {
        setArticles(data)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, JSON.stringify(params)])

  return {articles, loading}
}
