import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {NextResponse} from 'next/server'
import {UPLOAD_DIR} from '@/lib/uploads'

const CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

// Route dinamis untuk menyajikan gambar yang di-upload setelah build time.
// Next.js production server tidak selalu otomatis menyajikan file baru di public/uploads.
export async function GET(
  _req: Request,
  context: {params: Promise<{filename: string}>},
) {
  const {filename} = await context.params
  const safeName = path.basename(filename)
  if (!safeName || safeName !== filename || safeName.includes('..')) {
    return NextResponse.json({message: 'Nama file tidak valid'}, {status: 400})
  }

  const ext = path.extname(safeName).toLowerCase()
  const contentType = CONTENT_TYPES[ext]
  if (!contentType) {
    return NextResponse.json({message: 'Tipe file tidak didukung'}, {status: 400})
  }

  try {
    const filePath = path.join(UPLOAD_DIR, safeName)
    const buffer = await readFile(filePath)
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return NextResponse.json({message: 'File tidak ditemukan'}, {status: 404})
  }
}
