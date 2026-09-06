// Komponen logo kustom untuk header Sanity Studio (opsional).
// Didaftarkan lewat studio.components.logo di sanity.config.ts.
export function StudioLogo() {
  return (
    <span style={{fontWeight: 900, fontFamily: 'serif', letterSpacing: '-0.02em'}}>
      DATARADIO<span style={{color: '#B91C1C'}}>.ID</span>
    </span>
  )
}
