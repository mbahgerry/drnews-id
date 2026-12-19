import Link from 'next/link'
import Image from 'next/image'
import {getCategories} from '@/lib/db-queries'

// Footer multi-kolom bergaya newsroom profesional: profil redaksi, daftar rubrik utama,
// serta tautan informasi/legal yang rapi dengan aksen garis biru brand di sisi atas.
export default async function Footer() {
  const categories = await getCategories().catch(() => [])
  const topCategories = categories.slice(0, 6)

  return (
    <footer className="bg-ink text-slate-300 border-t-4 border-brand mt-12">
      <div className="max-w-6xl mx-auto px-4 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/10">
          {/* Kolom Brand & Profil Redaksi */}
          <div className="md:col-span-5">
            <Link href="/" className="inline-block bg-white rounded-md px-3 py-1.5 mb-4">
              <Image
                src="/images/logo-drnews.png"
                alt="Dataradio.id"
                width={376}
                height={127}
                className="h-7 w-auto"
              />
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Portal berita independen yang menyajikan kabar terkini Kota Depok, kebijakan daerah,
              ekonomi, nasional, dan internasional secara akurat serta berimbang.
            </p>
            <p className="mt-4 text-xs text-slate-500">
              Redaksi Dataradio.id · Kota Depok, Jawa Barat
            </p>
          </div>

          {/* Kolom Rubrik Utama */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">
              Rubrik Utama
            </h3>
            <ul className="space-y-2.5 text-sm">
              {topCategories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/kategori/${cat.slug}`}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {cat.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/artikel"
                  className="text-brand-light hover:text-white font-semibold transition-colors"
                >
                  Semua Artikel →
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom Redaksi & Informasi */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">
              Redaksi &amp; Informasi
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/tentang" className="text-slate-400 hover:text-white transition-colors">
                  Tentang &amp; Susunan Redaksi
                </Link>
              </li>
              <li>
                <Link href="/pedoman-media-siber" className="text-slate-400 hover:text-white transition-colors">
                  Pedoman Media Siber
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="text-slate-400 hover:text-white transition-colors">
                  Kontak &amp; Hak Jawab
                </Link>
              </li>
              <li>
                <Link href="/kebijakan-privasi" className="text-slate-400 hover:text-white transition-colors">
                  Kebijakan Privasi
                </Link>
              </li>
              <li>
                <Link href="/cari" className="text-slate-400 hover:text-white transition-colors">
                  Cari Berita
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-slate-400 hover:text-white transition-colors">
                  Panel Redaksi
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Dataradio.id. Seluruh hak cipta dilindungi.</p>
          <p>Berita Lokal Kota Depok, Nasional &amp; Internasional</p>
        </div>
      </div>
    </footer>
  )
}
