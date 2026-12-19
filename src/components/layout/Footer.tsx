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
          © {new Date().getFullYear()} Dataradio.id — Berita Lokal Kota Depok, Nasional &amp; Internasional
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-400">
          <Link href="/artikel" className="hover:text-white">
            Semua Artikel
          </Link>
          <Link href="/tentang" className="hover:text-white">
            Tentang &amp; Redaksi
          </Link>
          <Link href="/pedoman-media-siber" className="hover:text-white">
            Pedoman Media Siber
          </Link>
          <Link href="/kontak" className="hover:text-white">
            Kontak &amp; Hak Jawab
          </Link>
          <Link href="/kebijakan-privasi" className="hover:text-white">
            Kebijakan Privasi
          </Link>
          <Link href="/admin" className="hover:text-white">
            Panel Redaksi
          </Link>
        </nav>
      </div>
    </footer>
  )
}
