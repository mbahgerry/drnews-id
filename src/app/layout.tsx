import type {Metadata, Viewport} from 'next'
import {Geist, Geist_Mono} from 'next/font/google'
import './globals.css'
import {SITE_NAME, SITE_DESCRIPTION, SITE_URL} from '@/lib/constants'

const geistSans = Geist({variable: '--font-geist-sans', subsets: ['latin']})
const geistMono = Geist_Mono({variable: '--font-geist-mono', subsets: ['latin']})

// `metadataBase` wajib diisi supaya semua URL relatif (canonical, Open Graph image,
// manifest) otomatis diubah jadi URL absolut oleh Next.js. Tanpa ini Next.js
// mengeluarkan warning saat build dan sebagian crawler gagal membaca OG image.
//
// `title.template` menambahkan "— Dataradio.id" secara OTOMATIS ke setiap judul
// halaman. Karena itu, generateMetadata() di halaman manapun CUKUP mengembalikan
// judul murni saja (contoh: 'Ekonomi'), JANGAN ikut menempelkan nama situs lagi --
// kalau tidak, hasilnya jadi "Ekonomi — Dataradio.id — Dataradio.id".
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {default: SITE_NAME, template: `%s — ${SITE_NAME}`},
  description: SITE_DESCRIPTION,
  manifest: '/manifest.json',
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': `${SITE_URL}/rss.xml`,
    },
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'id_ID',
    url: SITE_URL,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [{url: `${SITE_URL}/images/logo-drnews.png`, alt: SITE_NAME}],
  },
  twitter: {
    card: 'summary_large_image',
    images: [`${SITE_URL}/images/logo-drnews.png`],
  },
}

export const viewport: Viewport = {
  themeColor: '#0257b2',
}

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  )
}
