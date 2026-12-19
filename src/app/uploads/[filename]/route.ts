import {mkdir, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {NextRequest, NextResponse} from 'next/server'
import sharp from 'sharp'
import {UPLOAD_DIR} from '@/lib/uploads'

const CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

// Target maksimal 250 KB agar 100% lolos batas crawler preview link WhatsApp (~300 KB).
const OG_MAX_BYTES = 250 * 1024

async function getOgThumbnail(safeName: string, sourceBuffer: Buffer): Promise<Buffer> {
  const cacheDir = path.join(UPLOAD_DIR, '.og-cache')
  const cachePath = path.join(cacheDir, `${safeName}.jpg`)

  try {
    return await readFile(cachePath)
  } catch {
    // Belum ada di cache — generate baru.
  }

  let output = await sharp(sourceBuffer)
    .rotate()
    .resize(1200, 630, {fit: 'cover', position: 'attention'})
    .jpeg({quality: 75, progressive: true, mozjpeg: true})
    .toBuffer()

  if (output.length > OG_MAX_BYTES) {
    output = await sharp(sourceBuffer)
      .rotate()
      .resize(1200, 630, {fit: 'cover', position: 'attention'})
      .jpeg({quality: 58, progressive: true, mozjpeg: true})
      .toBuffer()
  }

  if (output.length > OG_MAX_BYTES) {
    output = await sharp(sourceBuffer)
      .rotate()
      .resize(960, 504, {fit: 'cover', position: 'attention'})
      .jpeg({quality: 55, progressive: true, mozjpeg: true})
      .toBuffer()
  }

  await mkdir(cacheDir, {recursive: true}).catch(() => {})
  await writeFile(cachePath, output).catch(() => {})
  return output
}

async function resolveImageResponse(req: NextRequest, filename: string, headOnly: boolean) {
  const safeName = path.basename(filename)
  if (!safeName || safeName !== filename || safeName.includes('..')) {
    return NextResponse.json({message: 'Nama file tidak valid'}, {status: 400})
  }

  const ext = path.extname(safeName).toLowerCase()
  const contentType = CONTENT_TYPES[ext]
  if (!contentType) {
    return NextResponse.json({message: 'Tipe file tidak didukung'}, {status: 400})
  }

  const isOg = req.nextUrl.searchParams.get('og') === '1'

  try {
    const filePath = path.join(UPLOAD_DIR, safeName)
    const rawBuffer = await readFile(filePath)

    const bodyBuffer = isOg ? await getOgThumbnail(safeName, rawBuffer) : rawBuffer
    const finalType = isOg ? 'image/jpeg' : contentType

    const headers = {
      'Content-Type': finalType,
      'Content-Length': String(bodyBuffer.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
    }

    if (headOnly) {
      return new NextResponse(null, {status: 200, headers})
    }
    return new NextResponse(new Uint8Array(bodyBuffer), {status: 200, headers})
  } catch {
    return NextResponse.json({message: 'File tidak ditemukan'}, {status: 404})
  }
}

// Route dinamis untuk menyajikan gambar yang di-upload setelah build time,
// termasuk varian ?og=1 (1200x630 JPEG < 250 KB) khusus preview WhatsApp/sosmed.
export async function GET(
  req: NextRequest,
  context: {params: Promise<{filename: string}>},
) {
  const {filename} = await context.params
  return resolveImageResponse(req, filename, false)
}

export async function HEAD(
  req: NextRequest,
  context: {params: Promise<{filename: string}>},
) {
  const {filename} = await context.params
  return resolveImageResponse(req, filename, true)
}
