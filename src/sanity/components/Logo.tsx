// Komponen logo kustom untuk header Sanity Studio (opsional).
// Didaftarkan lewat studio.components.logo di sanity.config.ts.
//
// Warna & gaya huruf mengikuti brand resmi dataradio.id (biru #0257b2, sans-serif tebal),
// sama dengan --color-brand di src/app/globals.css. Versi sebelumnya masih memakai merah
// #B91C1C dan font serif -- sisa dari asumsi desain lama yang sudah tidak dipakai lagi
// di sisi situs publik.
export function StudioLogo() {
  return (
    <span style={{fontWeight: 900, letterSpacing: '-0.02em'}}>
      DATARADIO<span style={{color: '#0257b2'}}>.ID</span>
    </span>
  )
}
