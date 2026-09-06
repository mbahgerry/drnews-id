import Image from 'next/image'
import Link from 'next/link'
import {PortableText, type PortableTextComponents} from '@portabletext/react'
import {imageUrl} from '@/lib/sanity'

// Schema artikel mengizinkan blok gambar di dalam body (lihat src/sanity/schemas/article.ts:
// `of: [{type: 'block'}, {type: 'image', ...}]`). TANPA definisi `components.types.image`
// di bawah ini, <PortableText> tidak tahu cara merender blok tersebut -- gambar yang
// disisipkan editor di tengah artikel TIDAK akan muncul sama sekali di halaman
// (React hanya menampilkan teks peringatan "Unknown block type").
//
// Sekalian di sini: link eksternal otomatis dapat rel="noopener noreferrer" + target
// _blank, sedangkan link internal memakai <Link> Next.js supaya navigasinya instan.
const components: PortableTextComponents = {
  types: {
    image: ({value}) => {
      const src = imageUrl(value, 1200, 800)
      if (!src) return null
      return (
        <figure className="my-8">
          <Image
            src={src}
            alt={value?.alt || ''}
            width={1200}
            height={800}
            sizes="(max-width: 768px) 100vw, 768px"
            className="w-full h-auto"
          />
          {value?.alt && (
            <figcaption className="mt-2 text-sm text-gray-500 not-prose">{value.alt}</figcaption>
          )}
        </figure>
      )
    },
  },
  marks: {
    link: ({value, children}) => {
      const href: string = value?.href || ''
      const isInternal = href.startsWith('/') || href.startsWith('#')
      if (isInternal) {
        return (
          <Link href={href} className="text-brand underline underline-offset-2">
            {children}
          </Link>
        )
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand underline underline-offset-2"
        >
          {children}
        </a>
      )
    },
  },
  block: {
    blockquote: ({children}) => (
      <blockquote className="border-l-4 border-brand pl-4 italic text-gray-700">{children}</blockquote>
    ),
  },
}

export default function PortableTextBody({value}: {value: any[]}) {
  if (!Array.isArray(value) || value.length === 0) return null
  return <PortableText value={value} components={components} />
}
