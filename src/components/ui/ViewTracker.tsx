'use client'

import {useEffect} from 'react'

export default function ViewTracker({articleId}: {articleId: string}) {
  useEffect(() => {
    const key = `drnews_viewed_${articleId}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      // Lanjut jika sessionStorage tidak tersedia
    }

    void fetch('/api/views', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({articleId}),
      keepalive: true,
    }).catch(() => {})
  }, [articleId])

  return null
}
