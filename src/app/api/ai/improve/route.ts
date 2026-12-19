import {NextRequest, NextResponse} from 'next/server'
import {callAI} from '@/lib/ai'
import {guardAiRequest, capText} from '@/lib/api-guard'

// Dipanggil dari Studio atau panel /admin ("Perbaiki dengan AI").
// Menerima isi artikel apa adanya, minta AI kasih SARAN perbaikan --
// TIDAK menimpa isi artikel secara otomatis.
export async function POST(req: NextRequest) {
  const blocked = guardAiRequest(req)
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  try {
    const raw = await req.json()
    const title = capText(raw?.title, 300)
    const excerpt = capText(raw?.excerpt, 1000)
    const bodyText = capText(raw?.bodyText)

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

    const {text: suggestions, provider} = await callAI(system, userMessage, 800, raw?.provider)

    return NextResponse.json({suggestions, provider})
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({message: err.message || 'Terjadi kesalahan saat memanggil AI'}, {status: 500})
  }
}
