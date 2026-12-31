import {NextRequest, NextResponse} from 'next/server'
import {callAI, extractJsonObject} from '@/lib/ai'
import {getCurrentUser} from '@/lib/auth'
import {capText, guardAiRequest} from '@/lib/api-guard'

type PressReleasePayload = {
  title: string
  excerpt: string
  bodyHtml: string
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const blocked = guardAiRequest(req)
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  try {
    const raw = await req.json()
    const sourceText = capText(raw?.sourceText, 12000).trim()
    const angle = capText(raw?.angle, 300).trim()

    if (sourceText.length < 30) {
      return NextResponse.json(
        {message: 'Tempel teks siaran pers atau catatan lapangan minimal 30 karakter.'},
        {status: 400},
      )
    }

    const system = `Kamu adalah wartawan & editor berita Dataradio.id.
Ubah teks siaran pers atau catatan lapangan mentah menjadi draf artikel berita piramida terbalik (5W+1H) yang objektif, rapi, enak dibaca, sesuai PUEBI/EYD V, dan TIDAK menambahkan fakta fiktif di luar teks sumber.
Balas HANYA dalam format JSON valid:
{
  "title": "judul berita lugas, informatif, maksimal 95 karakter",
  "excerpt": "ringkasan 1-2 kalimat maksimal 220 karakter",
  "bodyHtml": "<p>paragraf lead...</p><p>paragraf isi...</p><h2>Subjudul jika perlu</h2><p>...</p>"
}
Gunakan hanya tag HTML aman: <p>, <h2>, <h3>, <ul>, <li>, <strong>, <em>, <blockquote>.`

    const userMessage = `${angle ? `Sudut pandang / fokus berita: ${angle}\n\n` : ''}Teks sumber:
${sourceText}`

    const {text, provider} = await callAI(system, userMessage, 1800, raw?.provider)
    const result = extractJsonObject<PressReleasePayload>(text)

    return NextResponse.json({
      draft: {
        title: String(result.title || '').trim(),
        excerpt: String(result.excerpt || '').trim(),
        bodyHtml: String(result.bodyHtml || '').trim(),
      },
      provider,
    })
  } catch (err: any) {
    console.error('AI press release error:', err)
    return NextResponse.json(
      {message: err?.message || 'Gagal merangkum siaran pers.'},
      {status: 500},
    )
  }
}
