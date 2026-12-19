import Link from 'next/link'
import Image from 'next/image'

// Footer sengaja pakai background gelap (--color-ink) -- meniru "dark section"
// yang jadi ciri khas id.mashable.com sebagai selingan dari dominasi putih di
// halaman lain, sekaligus jadi penutup halaman yang terasa lebih "premium".
export default function Footer() {
  return (
    <footer className="bg-ink text-white mt-16">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <Link href="/" className="inline-block bg-white px-2.5 py-1.5 mb-4">
          <Image
            src="/images/logo-drnews.png"
            alt="Dataradio.id"
            width={140}
            height={62}
            className="h-9 w-auto"
          />
        </Link>
        <p className="text-sm text-gray-400 mb-4">
          © {new Date().getFullYear()} Dataradio.id — Portal Berita Terkini
        </p>
        <nav className="flex gap-4 text-xs text-gray-400">
          <Link href="/artikel" className="hover:text-white">
            Semua Artikel
          </Link>
          <Link href="/studio" className="hover:text-white">
            Studio (Redaksi)
          </Link>
        </nav>
      </div>
    </footer>
  )
}
