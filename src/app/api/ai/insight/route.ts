import {NextRequest, NextResponse} from 'next/server'
import {callClaude} from '@/lib/anthropic'
import {guardAiRequest, capText} from '@/lib/api-guard'

// Dipanggil dari Studio (custom document action "Buat Insight AI").
// Menghasilkan SATU kalimat singkat yang akan tampil di section "Berita dan
// Wawasan yang Sedang Tren" di homepage -- bukan ringkasan artikel, tapi lebih
// ke "kenapa ini penting/menarik bagi pembaca", gaya penulisan yang mengundang klik.
export async function POST(req: NextRequest) {
  const blocked = guardAiRequest(req)
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  try {
    const raw = await req.json()
    const title = capText(raw?.title, 300)
    const excerpt = capText(raw?.excerpt, 1000)
    const bodyText = capText(raw?.bodyText)

    if (!title) {
      return NextResponse.json({message: 'Judul artikel kosong'}, {status: 400})
    }

    const system = `Kamu adalah editor media berita Dataradio.id yang menulis satu kalimat "insight"
untuk section "Berita dan Wawasan yang Sedang Tren" di homepage.
Insight ini BUKAN ringkasan artikel -- tapi satu kalimat tajam yang menjelaskan KENAPA
berita ini penting atau menarik bagi pembaca saat ini, gaya penulisan mengundang rasa ingin tahu
tanpa clickbait/menyesatkan. Maksimal 25 kata. Bahasa Indonesia. Balas HANYA kalimatnya saja,
tanpa tanda kutip, tanpa penjelasan tambahan.`

    const userMessage = `Judul: ${title}
Ringkasan: ${excerpt || '(tanpa ringkasan)'}
Isi artikel (potongan awal): ${bodyText.slice(0, 1000)}`

    const insight = await callClaude(system, userMessage, 100)

    return NextResponse.json({insight: insight.trim()})
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({message: err.message || 'Terjadi kesalahan saat memanggil AI'}, {status: 500})
  }
}
