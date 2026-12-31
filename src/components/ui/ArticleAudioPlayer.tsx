'use client'

import {useEffect, useRef, useState} from 'react'

export default function ArticleAudioPlayer({
  title,
  text,
  readingMinutes,
}: {
  title: string
  text: string
  readingMinutes: number
}) {
  const [supported, setSupported] = useState(false)
  const [state, setState] = useState<'idle' | 'playing' | 'paused'>('idle')
  const [rate, setRate] = useState(1)
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'speechSynthesis' in window)
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  function startSpeaking(nextRate = rate) {
    if (!supported) return
    const synth = window.speechSynthesis
    synth.cancel()

    const fullText = `${title}. ${text}`.slice(0, 6000)
    const utter = new SpeechSynthesisUtterance(fullText)
    utter.lang = 'id-ID'
    utter.rate = nextRate

    const voices = synth.getVoices()
    const idVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('id-id')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('id'))
    if (idVoice) utter.voice = idVoice

    utter.onstart = () => setState('playing')
    utter.onpause = () => setState('paused')
    utter.onresume = () => setState('playing')
    utter.onend = () => setState('idle')
    utter.onerror = () => setState('idle')

    utterRef.current = utter
    synth.speak(utter)
    setState('playing')
  }

  function handlePlayPause() {
    if (!supported) return
    const synth = window.speechSynthesis
    if (state === 'idle') {
      startSpeaking(rate)
      return
    }
    if (state === 'playing') {
      synth.pause()
      setState('paused')
      return
    }
    if (state === 'paused') {
      synth.resume()
      setState('playing')
    }
  }

  function handleStop() {
    if (!supported) return
    window.speechSynthesis.cancel()
    utterRef.current = null
    setState('idle')
  }

  function handleRateChange(nextRate: number) {
    setRate(nextRate)
    if (state !== 'idle') {
      startSpeaking(nextRate)
    }
  }

  if (!supported) return null

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={handlePlayPause}
          aria-label={state === 'playing' ? 'Jeda audio berita' : 'Dengarkan berita'}
          className="min-h-9 px-3.5 rounded-full bg-ink hover:bg-brand text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          {state === 'playing' ? (
            <>
              <span aria-hidden="true">⏸</span>
              <span>Jeda</span>
            </>
          ) : state === 'paused' ? (
            <>
              <span aria-hidden="true">▶</span>
              <span>Lanjut</span>
            </>
          ) : (
            <>
              <span aria-hidden="true">🔊</span>
              <span>Dengarkan Berita</span>
            </>
          )}
        </button>

        {state !== 'idle' && (
          <button
            type="button"
            onClick={handleStop}
            className="min-h-9 px-2.5 rounded-full border border-slate-300 bg-white text-slate-600 hover:text-red-600 text-xs font-semibold cursor-pointer shrink-0"
          >
            Stop
          </button>
        )}

        <span className="text-[11px] text-slate-500 hidden sm:inline truncate">
          {state === 'playing'
            ? 'Sedang membacakan artikel...'
            : state === 'paused'
              ? 'Dijeda'
              : `Audio otomatis · ±${readingMinutes} mnt`}
        </span>
      </div>

      <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Kecepatan baca">
        {[1, 1.25, 1.5].map((speed) => (
          <button
            key={speed}
            type="button"
            onClick={() => handleRateChange(speed)}
            className={`min-h-7 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
              rate === speed
                ? 'bg-brand text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-brand'
            }`}
          >
            {speed}x
          </button>
        ))}
      </div>
    </div>
  )
}
