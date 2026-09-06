'use client'

import {useEffect, useState} from 'react'

// Hook client-side untuk fitur seperti "sticky header yang menyusut saat scroll"
// atau "tombol back-to-top yang muncul setelah scroll sekian px". Belum dipakai
// di komponen manapun saat ini -- disediakan sebagai utility siap pakai untuk
// penyempurnaan UI interaktif ke depan.
export function useScrollPosition() {
  const [scrollY, setScrollY] = useState(0)

  useEffect(() => {
    function handleScroll() {
      setScrollY(window.scrollY)
    }
    window.addEventListener('scroll', handleScroll, {passive: true})
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return scrollY
}
