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
        <a href={url}></a>
      </blockquote>
      <Script
        src="https://platform.twitter.com/widgets.js"
        strategy="lazyOnload"
        onLoad={() => window.twttr?.widgets.load()}
      />
    </>
  )
}
