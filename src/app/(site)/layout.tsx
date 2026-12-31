import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import RadioPlayer from '@/components/layout/RadioPlayer'

// Route group (site) -- membungkus semua halaman publik (homepage, artikel, kategori, dst)
// dengan Header, Footer, dan sticky mini Radio DRFM player yang tidak terputus saat pindah halaman.
export default function SiteLayout({children}: {children: React.ReactNode}) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
      <RadioPlayer />
    </div>
  )
}
