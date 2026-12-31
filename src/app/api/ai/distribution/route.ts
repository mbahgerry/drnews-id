import {NextRequest, NextResponse} from 'next/server'
import {callAI, extractJsonObject} from '@/lib/ai'
import {getCurrentUser} from '@/lib/auth'
import {capText, guardAiRequest} from '@/lib/api-guard'

type DistributionPayload = {
  titles: string[]
  metaTitle: string
  metaDescription: string
  instagramCaption: string
  xThread: string[]
  whatsappBroadcast: string
  radioScript: string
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
    const bodyText = capText(raw?.bodyText, 6000)
    const slug = capText(raw?.slug, 150)

    if (!title && !bodyText) {
      return NextResponse.json(
        {message: 'Isi judul atau naskah berita terlebih dahulu.'},
        {status: 400},
      )
    }

    const system = `Kamu adalah kepala meja digital & redaksi siaran Radio DRFM / Dataradio.id.
Tugasmu membuat paket distribusi berita & SEO lengkap dalam Bahasa Indonesia yang akurat, faktual, dan tidak clickbait.
Balas HANYA dalam format JSON valid dengan struktur tepat berikut:
{
  "titles": ["3-5 alternatif judul: informatif, SEO Google, dan menarik untuk medsos"],
  "metaTitle": "judul SEO maksimal 60 karakter",
  "metaDescription": "deskripsi meta SEO 130-155 karakter",
  "instagramCaption": "caption IG/TikTok/FB lengkap dengan ajakan baca dan 4-6 hashtag relevan",
  "xThread": ["tweet 1 pembuka", "tweet 2 inti fakta", "tweet 3 penutup + tautan"],
  "whatsappBroadcast": "pesan broadcast WA/Telegram ringkas memakai bold *judul*, 2-3 poin fakta, dan placeholder [LINK]",
  "radioScript": "skrip bacaan penyiar Radio DRFM durasi 30-45 detik dengan gaya bahasa lisan hangat dan siap dibacakan on-air"
}`

    const userMessage = `Judul: ${title || '(belum ada)'}
Ringkasan: ${excerpt || '(kosong)'}
Slug: ${slug || '(belum ada)'}
Isi Berita:
${bodyText || '(kosong)'}`

    const {text, provider} = await callAI(system, userMessage, 1400, raw?.provider)
    const result = extractJsonObject<DistributionPayload>(text)

    return NextResponse.json({
      distribution: {
        titles: Array.isArray(result.titles) ? result.titles.slice(0, 5) : [],
        metaTitle: String(result.metaTitle || ''),
        metaDescription: String(result.metaDescription || ''),
        instagramCaption: String(result.instagramCaption || ''),
        xThread: Array.isArray(result.xThread) ? result.xThread.slice(0, 5) : [],
        whatsappBroadcast: String(result.whatsappBroadcast || ''),
        radioScript: String(result.radioScript || ''),
      },
      provider,
    })
  } catch (err: any) {
    console.error('AI distribution error:', err)
    return NextResponse.json(
      {message: err?.message || 'Gagal membuat paket distribusi AI.'},
      {status: 500},
    )
  }
}
