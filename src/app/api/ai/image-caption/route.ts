import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {NextRequest, NextResponse} from 'next/server'
import {callAIVision, extractJsonObject} from '@/lib/ai'
import {getCurrentUser} from '@/lib/auth'
import {capText, guardAiRequest} from '@/lib/api-guard'
import {UPLOAD_DIR} from '@/lib/uploads'

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

type CaptionPayload = {
  alt: string
  caption: string
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  const blocked = guardAiRequest(req)
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  try {
    const raw = await req.json()
    const imageUrl = capText(raw?.imageUrl, 500).trim()
    const title = capText(raw?.title, 300)

    if (!imageUrl || !imageUrl.startsWith('/uploads/')) {
      return NextResponse.json(
        {message: 'Unggah gambar utama ke server terlebih dahulu (/uploads/...).'},
        {status: 400},
      )
    }

    const rawFilename = imageUrl.replace(/^\/uploads\//, '').split('?')[0]
    const safeName = path.basename(rawFilename)
    if (!safeName || safeName !== rawFilename) {
      return NextResponse.json({message: 'Nama file gambar tidak valid.'}, {status: 400})
    }

    const ext = path.extname(safeName).toLowerCase()
    const mimeType = EXT_TO_MIME[ext]
    if (!mimeType) {
      return NextResponse.json({message: 'Format file gambar tidak didukung.'}, {status: 400})
    }

    const buffer = await readFile(path.join(UPLOAD_DIR, safeName))
    if (buffer.byteLength > 5 * 1024 * 1024) {
      return NextResponse.json({message: 'Ukuran gambar terlalu besar untuk dianalisis AI.'}, {status: 400})
    }

    const system = `Kamu adalah editor foto portal berita Dataradio.id.
Buat teks alt SEO yang singkat dan jelas serta keterangan gambar (caption) jurnalistik berbahasa Indonesia berdasarkan foto yang diberikan.
Jangan mengarang nama orang, tanggal, atau lokasi spesifik yang tidak terlihat di foto atau tidak disebut pada konteks judul.
Balas HANYA JSON valid:
{
  "alt": "teks alt deskriptif singkat maksimal 125 karakter",
  "caption": "keterangan foto jurnalistik 1 kalimat, diakhiri placeholder (Foto: Tim Dataradio.id)"
}`

    const userMessage = title
      ? `Konteks judul berita: ${title}\nDeskripsikan foto ini untuk teks alt SEO dan caption berita.`
      : 'Deskripsikan foto ini untuk teks alt SEO dan caption berita.'

    const {text, provider} = await callAIVision(
      system,
      userMessage,
      {mimeType, base64: buffer.toString('base64')},
      400,
      raw?.provider,
    )

    const result = extractJsonObject<CaptionPayload>(text)
    return NextResponse.json({
      alt: String(result.alt || '').trim().slice(0, 220),
      caption: String(result.caption || '').trim().slice(0, 500),
      provider,
    })
  } catch (err: any) {
    console.error('AI image caption error:', err)
    return NextResponse.json(
      {message: err?.message || 'Gagal menganalisis gambar dengan AI.'},
      {status: 500},
    )
  }
}
