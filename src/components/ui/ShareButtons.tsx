'use client'

// Client Component karena butuh akses window.location.href (URL saat ini di browser)
// dan event onClick untuk copy-link -- tidak bisa dilakukan di Server Component.
import {useEffect, useState} from 'react'

export default function ShareButtons({title}: {title: string}) {
  const [copied, setCopied] = useState(false)
  // URL diisi lewat useEffect, BUKAN dibaca langsung saat render. Membaca
  // window.location.href saat render membuat HTML hasil server (string kosong)
  // berbeda dari hasil render pertama di browser (URL asli) -- React menganggapnya
  // hydration mismatch dan membuang seluruh hasil render server untuk komponen ini.
  const [url, setUrl] = useState('')

  useEffect(() => {
    setUrl(window.location.href)
  }, [])

  function handleCopy() {
    if (!url) return
    navigator.clipboard.writeText(url).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      },
      () => {
        // navigator.clipboard butuh HTTPS (atau localhost). Kalau ditolak, jangan
        // sampai halaman ikut error -- cukup tidak menampilkan konfirmasi "Tersalin!".
      },
    )
  }

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)
  const linkClass =
    'text-sm px-3 py-1.5 border border-gray-300 rounded-full hover:border-brand hover:text-brand transition-colors'

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Bagikan:</span>
      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        WhatsApp
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        X / Twitter
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        Facebook
      </a>
      <button onClick={handleCopy} className={linkClass}>
        {copied ? 'Tersalin!' : 'Salin Link'}
      </button>
    </div>
  )
}
