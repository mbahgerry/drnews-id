export const metadata = {
  title: 'Dataradio.id — Studio',
  robots: {index: false, follow: false},
}

// Layout khusus untuk route /studio -- TIDAK mewarisi styling globals.css dari (site),
// karena Sanity Studio punya sistem styling sendiri (styled-components) yang bentrok
// kalau digabung dengan Tailwind global styles. `robots: noindex` supaya Google
// tidak meng-index halaman admin ini.
export default function StudioLayout({children}: {children: React.ReactNode}) {
  return children
}
