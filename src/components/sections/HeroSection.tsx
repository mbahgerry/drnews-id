import Link from 'next/link'
import Image from 'next/image'
import {imageUrl} from '@/lib/sanity'
import type {ArticleCard as ArticleCardType} from '@/types'

// Hero dengan card overlay "potongan diagonal" -- elemen paling khas dari referensi
// id.mashable.com. Dibuat dengan clip-path (bukan gambar/asset), jadi tetap ringan
// dan gampang disesuaikan ukurannya lewat Tailwind arbitrary value.
//
// CATATAN: komponen ini SENGAJA tidak dibungkus max-w-6xl -- dirender full-bleed
// (lebar penuh layar) di page.tsx, supaya menyatu visual dengan TrendingStrip
// (section gelap) yang langsung menempel di bawahnya, meniru gaya id.mashable.com.
export default function HeroSection({headline}: {headline: ArticleCardType | null}) {
  if (!headline) return null

  const src = imageUrl(headline.mainImage, 1920, 1080)

  return (
    <section>
      <Link href={`/artikel/${headline.slug}`} className="group block relative">
        <div className="relative w-full aspect-[16/9] md:aspect-[21/9] overflow-hidden bg-gray-100">
          {src && (
            <Image
              src={src}
              alt={headline.mainImage?.alt || headline.title}
              fill
              sizes="100vw"
              priority
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          )}
        </div>

        <div className="absolute bottom-0 left-0 bg-white p-6 md:p-10 max-w-xl [clip-path:polygon(4%_0,100%_0,100%_100%,0_100%)]">
          {headline.category && (
            <span className="inline-block bg-brand text-white text-xs font-bold uppercase tracking-wider px-2 py-1 mb-3">
              {headline.category.title}
            </span>
          )}
          <h1 className="font-serif text-2xl md:text-4xl font-black leading-[1.05] tracking-tight">
            {headline.title}
          </h1>
        </div>
      </Link>
    </section>
  )
}
