import type {Metadata} from 'next'
import NotFoundContent from '@/components/ui/NotFoundContent'

export const metadata: Metadata = {
  title: 'Halaman Tidak Ditemukan',
  robots: {index: false, follow: false},
}

// Boundary 404 paling luar -- dipakai untuk URL yang tidak cocok dengan route mana pun.
export default function NotFound() {
  return <NotFoundContent />
}
