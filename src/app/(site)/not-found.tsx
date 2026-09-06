import NotFoundContent from '@/components/ui/NotFoundContent'

// Boundary 404 untuk halaman di dalam route group (site) -- yaitu saat notFound()
// dipanggil dari halaman artikel/kategori/tag/penulis karena slug-nya tidak ada.
// Karena berada di dalam (site), halaman ini tetap tampil lengkap dengan Header & Footer.
export default function SiteNotFound() {
  return <NotFoundContent />
}
