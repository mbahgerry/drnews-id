import {NextRequest, NextResponse} from 'next/server'
import {callClaude} from '@/lib/anthropic'

// Dipanggil dari Studio (custom document action "Perbaiki dengan AI").
// Menerima isi artikel apa adanya, minta Claude kasih SARAN perbaikan --
// TIDAK menimpa isi artikel secara otomatis. Editor tetap yang memutuskan
// bagian mana yang mau dipakai, supaya tulisan tetap terasa "manusiawi"
// dan editor tidak kehilangan kendali atas naskahnya sendiri.
export async function POST(req: NextRequest) {
  try {
    const {title, excerpt, bodyText} = await req.json()

    if (!bodyText) {
      return NextResponse.json({message: 'Isi artikel (body) kosong, tidak ada yang bisa dianalisis'}, {status: 400})
    }

    const system = `Kamu adalah editor senior di media berita berbahasa Indonesia bernama Dataradio.id.
Tugasmu memberi SARAN perbaikan naskah -- bukan menulis ulang seluruhnya.
Fokus pada: kejelasan kalimat, tata bahasa, alur logika, dan potensi klaim yang butuh sumber/verifikasi.
Jangan ubah fakta atau sudut pandang penulis. Jawab dalam Bahasa Indonesia, format poin-poin singkat, maksimal 6 poin.`

    const userMessage = `Judul: ${title || '(tanpa judul)'}
Ringkasan: ${excerpt || '(tanpa ringkasan)'}

Isi artikel:
${bodyText}`

    const suggestions = await callClaude(system, userMessage, 800)

    return NextResponse.json({suggestions})
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({message: err.message || 'Terjadi kesalahan saat memanggil AI'}, {status: 500})
  }
}
