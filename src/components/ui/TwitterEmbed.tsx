'use client'

import Script from 'next/script'
import {useEffect} from 'react'

declare global {
  interface Window {
    twttr?: {widgets: {load: () => void}}
  }
}

export default function TwitterEmbed({url}: {url: string}) {
  useEffect(() => {
    if (window.twttr) {
      window.twttr.widgets.load()
    }
  }, [url])

  return (
    <>
      <blockquote className="twitter-tweet">
        {/* Teks link diisi (bukan <a> kosong seperti sebelumnya) supaya kalau script
            widget X/Twitter gagal dimuat -- diblokir adblock, jaringan lambat, atau
            tweet-nya dihapus -- pembaca tetap melihat tautan yang bisa diklik,
            bukan blok kosong tanpa penjelasan. */}
        <a href={url} target="_blank" rel="noopener noreferrer">
          Lihat postingan di X (Twitter)
        </a>
      </blockquote>
      <Script
        src="https://platform.twitter.com/widgets.js"
        strategy="lazyOnload"
        onLoad={() => window.twttr?.widgets.load()}
      />
    </>
  )
}
