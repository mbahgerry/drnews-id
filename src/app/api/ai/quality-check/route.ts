import {NextRequest, NextResponse} from 'next/server'
import {callAI, extractJsonObject} from '@/lib/ai'
import {getCurrentUser} from '@/lib/auth'
import {capText, guardAiRequest} from '@/lib/api-guard'

type QualityCheckPayload = {
  score: number
  summary: string
  fiveW1H: {
    who: boolean
    what: boolean
    when: boolean
    where: boolean
    why: boolean
    how: boolean
  }
  issues: string[]
  suggestions: string[]
  mediaSiberNote: string
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const blocked = guardAiRequest(req)
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  try {
    const raw = await req.json()
    const title = capText(raw?.title, 300)
    const excerpt = capText(raw?.excerpt, 1000)
    const bodyText = capText(raw?.bodyText, 8000)

    if (!title && !bodyText) {
      return NextResponse.json(
        {message: 'Isi judul atau naskah berita terlebih dahulu.'},
        {status: 400},
      )
    }

    const system = `Kamu adalah redaktur senior & pemeriksa kualitas berita Dataradio.id yang ketat terhadap PUEBI/EYD V, struktur 5W+1H, keberimbangan narasumber, dan Pedoman Media Siber Dewan Pers.
Evaluasi naskah berita secara objektif dan balas HANYA dalam format JSON valid berikut:
{
  "score": 0,
  "summary": "penilaian singkat 1-2 kalimat",
  "fiveW1H": {
    "who": true,
    "what": true,
    "when": true,
    "where": true,
    "why": false,
    "how": true
  },
  "issues": ["daftar temuan typo, kalimat ambigu, atau kekurangan fakta"],
  "suggestions": ["saran perbaikan konkret sebelum diajukan ke redaktur"],
  "mediaSiberNote": "catatan kepatuhan Pedoman Media Siber (keberimbangan, verifikasi, potensi pencemaran nama baik, perlindungan anak, dll.)"
}
Catatan: score adalah angka bulat 0-100.`

    const userMessage = `Judul: ${title || '(belum ada)'}
Ringkasan: ${excerpt || '(kosong)'}
Isi Berita:
${bodyText || '(kosong)'}`

    const {text, provider} = await callAI(system, userMessage, 1200, raw?.provider)
    const result = extractJsonObject<QualityCheckPayload>(text)

    return NextResponse.json({
      check: {
        score: Math.min(100, Math.max(0, Math.round(Number(result.score) || 0))),
        summary: String(result.summary || ''),
        fiveW1H: {
          who: Boolean(result.fiveW1H?.who),
          what: Boolean(result.fiveW1H?.what),
          when: Boolean(result.fiveW1H?.when),
          where: Boolean(result.fiveW1H?.where),
          why: Boolean(result.fiveW1H?.why),
          how: Boolean(result.fiveW1H?.how),
        },
        issues: Array.isArray(result.issues) ? result.issues.slice(0, 10) : [],
        suggestions: Array.isArray(result.suggestions) ? result.suggestions.slice(0, 10) : [],
        mediaSiberNote: String(result.mediaSiberNote || ''),
      },
      provider,
    })
  } catch (err: any) {
    console.error('AI quality check error:', err)
    return NextResponse.json(
      {message: err?.message || 'Gagal memeriksa kualitas naskah.'},
      {status: 500},
    )
  }
}
