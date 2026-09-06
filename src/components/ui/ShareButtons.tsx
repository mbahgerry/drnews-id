'use client'

// Client Component karena butuh akses window.location.href (URL saat ini di browser)
// dan event onClick untuk copy-link -- tidak bisa dilakukan di Server Component.
import {useState} from 'react'

export default function ShareButtons({title}: {title: string}) {
  const [copied, setCopied] = useState(false)

  function getUrl() {
    return typeof window !== 'undefined' ? window.location.href : ''
  }

  function handleCopy() {
    navigator.clipboard.writeText(getUrl())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const encodedUrl = encodeURIComponent(getUrl())
  const encodedTitle = encodeURIComponent(title)

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Bagikan:</span>
      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm px-3 py-1.5 border border-gray-300 rounded-full hover:border-brand hover:text-brand"
      >
        WhatsApp
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm px-3 py-1.5 border border-gray-300 rounded-full hover:border-brand hover:text-brand"
      >
        X / Twitter
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm px-3 py-1.5 border border-gray-300 rounded-full hover:border-brand hover:text-brand"
      >
        Facebook
      </a>
      <button
        onClick={handleCopy}
        className="text-sm px-3 py-1.5 border border-gray-300 rounded-full hover:border-brand hover:text-brand"
      >
        {copied ? 'Tersalin!' : 'Salin Link'}
      </button>
    </div>
  )
}
