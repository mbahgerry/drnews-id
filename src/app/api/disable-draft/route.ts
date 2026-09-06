import {draftMode} from 'next/headers'
import {redirect} from 'next/navigation'

// Endpoint untuk KELUAR dari Draft Mode -- editor bisa akses ini lewat tombol
// "Exit Preview" yang nanti kita taruh di halaman artikel saat mode draft aktif.
export async function GET() {
  const draft = await draftMode()
  draft.disable()
  redirect('/')
}
