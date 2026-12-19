'use client'

import {useEffect, useState} from 'react'

function WhatsAppIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.95L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.93-11.92 0-3.18-1.24-6.17-3.48-8.42Zm-8.46 18.33h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.85 9.85 0 0 1-1.52-5.27c0-5.46 4.45-9.9 9.91-9.9 2.65 0 5.14 1.03 7.01 2.9a9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.45 9.88-9.92 9.88Zm5.44-7.43c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
    </svg>
  )
}

function TelegramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.94 4.66a1.1 1.1 0 0 0-1.13-.15L2.64 11.73a1.05 1.05 0 0 0 .06 1.98l4.53 1.53 1.76 5.56a.9.9 0 0 0 1.49.38l2.58-2.5 4.46 3.31a1.1 1.1 0 0 0 1.73-.65l3.01-15.46a1.1 1.1 0 0 0-.32-1.22ZM9.4 14.7l8.22-6.15-6.66 7.5-.31 2.91-1.25-4.26Z" />
    </svg>
  )
}

function LinkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function NativeShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  )
}

function useShareState(title: string) {
  const [copied, setCopied] = useState(false)
  const [url, setUrl] = useState('')
  const [canNativeShare, setCanNativeShare] = useState(false)

  useEffect(() => {
    setUrl(window.location.href)
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function')
  }, [])

  function handleCopy() {
    if (!url) return
    navigator.clipboard.writeText(url).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      },
      () => {},
    )
  }

  function handleNativeShare() {
    if (!url || typeof navigator === 'undefined' || !navigator.share) return
    navigator.share({title, url}).catch(() => {})
  }

  const encodedUrl = encodeURIComponent(url)
  const encodedTitle = encodeURIComponent(title)

  return {
    copied,
    canNativeShare,
    handleCopy,
    handleNativeShare,
    links: {
      whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    },
  }
}

export default function ShareButtons({title}: {title: string}) {
  const {copied, handleCopy, links} = useShareState(title)
  const linkClass =
    'inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 border border-slate-200 bg-white rounded-full text-slate-700 hover:border-brand hover:text-brand transition-colors cursor-pointer'

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bagikan:</span>
      <a href={links.whatsapp} target="_blank" rel="noopener noreferrer" className={linkClass}>
        <WhatsAppIcon />
        <span>WhatsApp</span>
      </a>
      <a href={links.twitter} target="_blank" rel="noopener noreferrer" className={linkClass}>
        <XIcon />
        <span>X</span>
      </a>
      <a href={links.facebook} target="_blank" rel="noopener noreferrer" className={linkClass}>
        <FacebookIcon />
        <span>Facebook</span>
      </a>
      <a href={links.telegram} target="_blank" rel="noopener noreferrer" className={linkClass}>
        <TelegramIcon />
        <span>Telegram</span>
      </a>
      <button type="button" onClick={handleCopy} className={linkClass}>
        {copied ? <CheckIcon /> : <LinkIcon />}
        <span>{copied ? 'Tersalin!' : 'Salin Link'}</span>
      </button>
    </div>
  )
}

// Tombol bagikan sticky mengambang:
// - Desktop (lg+): dock vertikal mengambang di tepi kiri layar (tengah vertikal)
// - Mobile/Tablet (<lg): bar kapsul mengambang di bawah layar, otomatis sembunyi
//   saat mencapai footer agar tidak pernah menutupi teks copyright/tautan footer.
export function FloatingShareBar({title}: {title: string}) {
  const {copied, canNativeShare, handleCopy, handleNativeShare, links} = useShareState(title)
  const [hideOnFooter, setHideOnFooter] = useState(false)

  useEffect(() => {
    const footer = document.getElementById('site-footer')
    if (!footer || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        setHideOnFooter(entries.some((entry) => entry.isIntersecting))
      },
      {threshold: 0.05},
    )
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])

  const iconBtnBase =
    'w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer'

  return (
    <>
      {/* Desktop: Floating Vertical Dock (Kiri) */}
      <aside
        aria-label="Bagikan artikel ke media sosial"
        className="hidden lg:flex fixed left-4 xl:left-8 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-1.5 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-lg shadow-slate-900/10 rounded-2xl p-2"
      >
        <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 pt-1 pb-0.5">
          Share
        </span>

        <a
          href={links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          title="Bagikan ke WhatsApp"
          aria-label="Bagikan ke WhatsApp"
          className={`${iconBtnBase} text-slate-600 hover:bg-[#25D366] hover:text-white`}
        >
          <WhatsAppIcon />
        </a>

        <a
          href={links.twitter}
          target="_blank"
          rel="noopener noreferrer"
          title="Bagikan ke X / Twitter"
          aria-label="Bagikan ke X / Twitter"
          className={`${iconBtnBase} text-slate-600 hover:bg-black hover:text-white`}
        >
          <XIcon />
        </a>

        <a
          href={links.facebook}
          target="_blank"
          rel="noopener noreferrer"
          title="Bagikan ke Facebook"
          aria-label="Bagikan ke Facebook"
          className={`${iconBtnBase} text-slate-600 hover:bg-[#1877F2] hover:text-white`}
        >
          <FacebookIcon />
        </a>

        <a
          href={links.telegram}
          target="_blank"
          rel="noopener noreferrer"
          title="Bagikan ke Telegram"
          aria-label="Bagikan ke Telegram"
          className={`${iconBtnBase} text-slate-600 hover:bg-[#229ED9] hover:text-white`}
        >
          <TelegramIcon />
        </a>

        <span className="w-6 h-px bg-slate-200 my-0.5" aria-hidden="true" />

        <div className="relative">
          <button
            type="button"
            onClick={handleCopy}
            title={copied ? 'Tautan tersalin!' : 'Salin tautan artikel'}
            aria-label="Salin tautan artikel"
            className={
              copied
                ? `${iconBtnBase} bg-emerald-600 text-white`
                : `${iconBtnBase} text-slate-600 hover:bg-brand hover:text-white`
            }
          >
            {copied ? <CheckIcon /> : <LinkIcon />}
          </button>
          {copied && (
            <span className="absolute left-full ml-2.5 top-1/2 -translate-y-1/2 whitespace-nowrap bg-ink text-white text-[11px] font-semibold px-2.5 py-1 rounded-md shadow-md">
              Link tersalin!
            </span>
          )}
        </div>
      </aside>

      {/* Mobile & Tablet: Floating Bottom Pill Bar (otomatis menepi saat masuk footer) */}
      <aside
        aria-label="Bagikan artikel ke media sosial"
        className={`lg:hidden fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl shadow-slate-900/15 rounded-full px-3 py-1.5 transition-all duration-200 ${
          hideOnFooter ? 'translate-y-24 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 pl-1 pr-1.5">
          Bagikan
        </span>

        <a
          href={links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Bagikan ke WhatsApp"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#128C7E] bg-[#25D366]/10 active:bg-[#25D366] active:text-white"
        >
          <WhatsAppIcon />
        </a>

        <a
          href={links.twitter}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Bagikan ke X / Twitter"
          className="w-9 h-9 rounded-full flex items-center justify-center text-slate-800 bg-slate-100 active:bg-black active:text-white"
        >
          <XIcon />
        </a>

        <a
          href={links.facebook}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Bagikan ke Facebook"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#1877F2] bg-[#1877F2]/10 active:bg-[#1877F2] active:text-white"
        >
          <FacebookIcon />
        </a>

        <a
          href={links.telegram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Bagikan ke Telegram"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#229ED9] bg-[#229ED9]/10 active:bg-[#229ED9] active:text-white"
        >
          <TelegramIcon />
        </a>

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Salin tautan artikel"
          className={
            copied
              ? 'h-9 px-3 rounded-full flex items-center gap-1 bg-emerald-600 text-white text-xs font-bold'
              : 'w-9 h-9 rounded-full flex items-center justify-center text-slate-700 bg-slate-100 active:bg-brand active:text-white'
          }
        >
          {copied ? (
            <>
              <CheckIcon />
              <span>Tersalin</span>
            </>
          ) : (
            <LinkIcon />
          )}
        </button>

        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            aria-label="Bagikan lewat aplikasi lain"
            className="w-9 h-9 rounded-full flex items-center justify-center text-brand bg-brand/10"
          >
            <NativeShareIcon />
          </button>
        )}
      </aside>
    </>
  )
}
