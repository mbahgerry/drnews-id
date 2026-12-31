'use client'

import {useEffect, useRef, useState} from 'react'
import {RADIO_STATION_NAME, RADIO_STREAM_URL} from '@/lib/constants'

type DockSide = 'left' | 'right'

const SIDE_STORAGE_KEY = 'drnews_radio_side'

export default function RadioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [side, setSide] = useState<DockSide>('right')
  const [hovered, setHovered] = useState(false)
  const [pinnedOpen, setPinnedOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [buffering, setBuffering] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.85)
  const [errorMsg, setErrorMsg] = useState('')

  const hasStream = Boolean(RADIO_STREAM_URL)
  const isExpanded = hovered || pinnedOpen

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDE_STORAGE_KEY)
      if (saved === 'left' || saved === 'right') {
        setSide(saved)
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, [])

  useEffect(() => {
    if (!audioRef.current) return
    audioRef.current.volume = muted ? 0 : volume
  }, [volume, muted])

  function toggleSide() {
    const next: DockSide = side === 'right' ? 'left' : 'right'
    setSide(next)
    try {
      localStorage.setItem(SIDE_STORAGE_KEY, next)
    } catch {
      // Abaikan
    }
  }

  async function togglePlay() {
    setErrorMsg('')
    if (!hasStream) {
      setPinnedOpen(true)
      setErrorMsg('URL streaming belum dikonfigurasi (NEXT_PUBLIC_RADIO_STREAM_URL).')
      return
    }

    const audio = audioRef.current
    if (!audio) return

    if (playing) {
      audio.pause()
      setPlaying(false)
      setBuffering(false)
      return
    }

    try {
      setBuffering(true)
      if (!audio.src) {
        audio.src = RADIO_STREAM_URL
      }
      audio.volume = muted ? 0 : volume
      await audio.play()
      setPlaying(true)
      setPinnedOpen(true)
    } catch {
      setPlaying(false)
      setErrorMsg('Gagal memutar siaran. Coba lagi sebentar lagi.')
    } finally {
      setBuffering(false)
    }
  }

  function handleCollapse() {
    setPinnedOpen(false)
    setHovered(false)
  }

  const isRight = side === 'right'

  return (
    <div
      className={`fixed bottom-20 lg:bottom-5 z-40 flex items-end ${
        isRight ? 'right-0 flex-row-reverse' : 'left-0 flex-row'
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Audio element tetap terpasang agar streaming tidak putus saat player disembunyikan */}
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => {
          setPlaying(true)
          setBuffering(false)
          setErrorMsg('')
        }}
        onPause={() => setPlaying(false)}
        onWaiting={() => setBuffering(true)}
        onError={() => {
          setPlaying(false)
          setBuffering(false)
          setErrorMsg('Koneksi streaming terputus.')
        }}
      />

      {/* Tab kecil saat tersembunyi di tepi kiri/kanan */}
      <button
        type="button"
        onClick={() => setPinnedOpen((prev) => !prev)}
        aria-label={isExpanded ? 'Sembunyikan pemutar radio' : `Buka pemutar ${RADIO_STATION_NAME}`}
        title={RADIO_STATION_NAME}
        className={`group flex items-center gap-1.5 bg-ink/95 hover:bg-brand text-white border border-white/15 shadow-lg transition-all cursor-pointer py-2.5 px-2.5 ${
          isRight ? 'rounded-l-xl border-r-0' : 'rounded-r-xl border-l-0'
        } ${isExpanded ? 'opacity-90' : 'opacity-95'}`}
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          {playing && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-80" />
          )}
          <span
            className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
              playing ? 'bg-red-500' : 'bg-brand-light'
            }`}
          />
        </span>
        <svg
          className="w-4 h-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
          <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
          <circle cx="12" cy="12" r="2" />
          <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
          <path d="M19.1 4.9C23 8.8 23 15.1 19.1 19" />
        </svg>
        {!isExpanded && (
          <span className="text-[10px] font-extrabold tracking-wider uppercase hidden sm:inline pr-0.5">
            {playing ? 'ON AIR' : 'DRFM'}
          </span>
        )}
      </button>

      {/* Panel Mini Player yang muncul saat hover atau diklik */}
      <div
        className={`overflow-hidden transition-all duration-250 ease-out ${
          isExpanded
            ? 'max-w-[calc(100vw-3.25rem)] sm:max-w-sm opacity-100 translate-x-0 pointer-events-auto'
            : `max-w-0 opacity-0 pointer-events-none ${
                isRight ? 'translate-x-4' : '-translate-x-4'
              }`
        }`}
      >
        <div
          className={`bg-ink/95 backdrop-blur-md text-white border border-white/15 shadow-2xl px-3 py-2.5 flex flex-col gap-1.5 min-w-[255px] sm:min-w-[300px] ${
            isRight ? 'rounded-l-xl mr-0.5 border-r-0' : 'rounded-r-xl ml-0.5 border-l-0'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {/* Tombol Play / Pause */}
            <button
              type="button"
              onClick={togglePlay}
              disabled={buffering}
              aria-label={playing ? 'Hentikan siaran' : 'Putar siaran langsung'}
              className="w-9 h-9 rounded-full bg-brand hover:bg-brand-dark text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-60"
            >
              {buffering ? (
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : playing ? (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg className="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            {/* Info Stasiun */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold tracking-wide truncate">
                  {RADIO_STATION_NAME}
                </span>
                {playing && (
                  <span className="text-[9px] font-black uppercase tracking-wider bg-red-600 text-white px-1.5 py-0.5 rounded-sm shrink-0">
                    LIVE
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {buffering
                  ? 'Menghubungkan siaran...'
                  : playing
                    ? 'Siaran langsung aktif'
                    : hasStream
                      ? 'Klik play untuk dengarkan'
                      : 'Stream belum diatur'}
              </p>
            </div>

            {/* Kontrol Sisi & Tutup */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleSide}
                title={isRight ? 'Pindah ke tepi kiri' : 'Pindah ke tepi kanan'}
                aria-label={isRight ? 'Pindah pemutar ke sisi kiri' : 'Pindah pemutar ke sisi kanan'}
                className="w-7 h-7 rounded-md hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center text-xs cursor-pointer transition-colors"
              >
                {isRight ? '←' : '→'}
              </button>
              <button
                type="button"
                onClick={handleCollapse}
                title="Sembunyikan ke tepi layar"
                aria-label="Sembunyikan pemutar radio"
                className="w-7 h-7 rounded-md hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center text-sm cursor-pointer transition-colors"
              >
                ×
              </button>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
              className="text-slate-300 hover:text-white text-[11px] font-semibold cursor-pointer shrink-0 w-6 text-center"
            >
              {muted || volume === 0 ? '🔇' : '🔊'}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const next = Number.parseFloat(e.target.value)
                setVolume(next)
                if (next > 0 && muted) setMuted(false)
              }}
              aria-label="Volume radio"
              className="flex-1 h-1 accent-brand-light cursor-pointer"
            />
          </div>

          {errorMsg && (
            <p className="text-[10px] text-amber-300 leading-snug">{errorMsg}</p>
          )}
        </div>
      </div>
    </div>
  )
}
