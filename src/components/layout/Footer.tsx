import Link from 'next/link'
import Image from 'next/image'
import {getCategories} from '@/lib/db-queries'

// Footer multi-kolom bergaya newsroom profesional: profil redaksi, daftar rubrik utama,
// serta tautan informasi/legal yang rapi dengan aksen garis biru brand di sisi atas.
export default async function Footer() {
  const categories = await getCategories().catch(() => [])
  const topCategories = categories.slice(0, 6)

  return (
    <footer id="site-footer" className="bg-ink text-slate-300 border-t-4 border-brand mt-10 md:mt-12">
      <div className="max-w-6xl mx-auto px-4 pt-9 pb-20 md:pt-12 md:pb-8">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-8 md:gap-10 pb-8 md:pb-10 border-b border-white/10">
          {/* Kolom Brand & Profil Redaksi */}
          <div className="col-span-2 md:col-span-5">
            <Link href="/" className="inline-block bg-white rounded-md px-3 py-1.5 mb-3.5">
              <Image
                src="/images/logo-drnews.png"
                alt="Dataradio.id"
                width={376}
                height={127}
                className="h-7 w-auto"
              />
            </Link>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
              Portal berita independen yang menyajikan kabar terkini Kota Depok, kebijakan daerah,
              ekonomi, nasional, dan internasional secara akurat serta berimbang.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Redaksi Dataradio.id · Kota Depok, Jawa Barat
            </p>
          </div>

          {/* Kolom Rubrik Utama (sejajar 2 kolom dengan Redaksi di mobile) */}
          <div className="col-span-1 md:col-span-3">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-white mb-3">
              Rubrik Utama
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              {topCategories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/kategori/${cat.slug}`}
                    className="inline-block py-0.5 text-slate-400 hover:text-white transition-colors"
                  >
                    {cat.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/artikel"
                  className="inline-block py-0.5 text-brand-light hover:text-white font-semibold transition-colors"
                >
                  Semua Artikel →
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom Redaksi & Informasi */}
          <div className="col-span-1 md:col-span-4">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-white mb-3">
              Redaksi &amp; Info
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/tentang" className="inline-block py-0.5 text-slate-400 hover:text-white transition-colors">
                  Tentang &amp; Redaksi
                </Link>
              </li>
              <li>
                <Link href="/pedoman-media-siber" className="inline-block py-0.5 text-slate-400 hover:text-white transition-colors">
                  Pedoman Media Siber
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="inline-block py-0.5 text-slate-400 hover:text-white transition-colors">
                  Kontak &amp; Hak Jawab
                </Link>
              </li>
              <li>
                <Link href="/kebijakan-privasi" className="inline-block py-0.5 text-slate-400 hover:text-white transition-colors">
                  Kebijakan Privasi
                </Link>
              </li>
              <li>
                <Link href="/cari" className="inline-block py-0.5 text-slate-400 hover:text-white transition-colors">
                  Cari Berita
                </Link>
              </li>
              <li>
                <Link href="/admin" className="inline-block py-0.5 text-slate-400 hover:text-white transition-colors">
                  Panel Redaksi
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Dataradio.id. Seluruh hak cipta dilindungi.</p>
          <p>Berita Lokal Kota Depok, Nasional &amp; Internasional</p>
        </div>
      </div>
    </footer>
  )
}
