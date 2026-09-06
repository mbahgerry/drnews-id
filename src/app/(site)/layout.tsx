import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'

// Route group (site) -- membungkus semua halaman publik (homepage, artikel, kategori, dst)
// dengan Header & Footer. Route /studio SENGAJA ada di luar folder (site), jadi tidak
// ikut kena layout ini -- Studio tampil full-screen tanpa Header/Footer berita.
export default function SiteLayout({children}: {children: React.ReactNode}) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  )
}
