import Link from 'next/link'

// Isi halaman 404 yang dipakai bersama oleh dua boundary:
//   - src/app/(site)/not-found.tsx  -> untuk notFound() dari halaman artikel/kategori/tag/penulis
//     (tampil lengkap dengan Header & Footer, karena berada di dalam route group (site))
//   - src/app/not-found.tsx         -> untuk URL yang tidak cocok dengan route mana pun
export default function NotFoundContent() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-24 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-brand mb-3">Error 404</p>
      <h1 className="font-serif text-4xl md:text-5xl font-black tracking-tight mb-4">
        Halaman tidak ditemukan
      </h1>
      <p className="text-gray-600 mb-8">
        Halaman yang Mbah cari mungkin sudah dipindahkan, dihapus, atau alamatnya salah ketik.
      </p>
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <Link
          href="/"
          className="bg-brand text-white px-5 py-2.5 text-sm font-semibold hover:bg-brand-dark transition-colors"
        >
          Kembali ke Beranda
        </Link>
        <Link
          href="/artikel"
          className="border border-gray-300 px-5 py-2.5 text-sm font-semibold hover:border-brand hover:text-brand transition-colors"
        >
          Lihat Semua Artikel
        </Link>
      </div>
    </div>
  )
}
