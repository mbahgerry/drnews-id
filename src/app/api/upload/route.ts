import {randomUUID} from 'node:crypto'
import {mkdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {NextRequest, NextResponse} from 'next/server'
import {getCurrentUser} from '@/lib/auth'
import {prisma} from '@/lib/prisma'
import {ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, UPLOAD_DIR} from '@/lib/uploads'

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({message: 'Harus login terlebih dahulu'}, {status: 401})
  }

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({message: 'Form data tidak valid'}, {status: 400})
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({message: 'File gambar wajib dikirim'}, {status: 400})
  }

  const ext = ALLOWED_IMAGE_TYPES[file.type]
  if (!ext) {
    return NextResponse.json(
      {message: 'Format gambar harus JPG, PNG, WebP, atau GIF'},
      {status: 400},
    )
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {message: 'Ukuran gambar maksimal 5 MB'},
      {status: 400},
    )
  }

  const rawAlt = formData.get('alt')
  const rawCaption = formData.get('caption')
  const alt = typeof rawAlt === 'string' ? rawAlt.trim().slice(0, 220) : ''
  const caption = typeof rawCaption === 'string' ? rawCaption.trim().slice(0, 500) : ''

  try {
    await mkdir(UPLOAD_DIR, {recursive: true})
    const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
    const url = `/uploads/${filename}`
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(UPLOAD_DIR, filename), buffer)

    const media = await prisma.mediaItem.create({
      data: {
        filename,
        url,
        originalName: (file.name || filename).slice(0, 255),
        alt,
        caption,
        mimeType: file.type,
        sizeBytes: file.size,
        uploadedById: user.id,
      },
      select: {
        id: true,
        filename: true,
        url: true,
        originalName: true,
        alt: true,
        caption: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    }).catch(() => null)

    return NextResponse.json({url, filename, media})
  } catch (err) {
    console.error('Upload gambar gagal:', err)
    return NextResponse.json({message: 'Gagal menyimpan gambar di server'}, {status: 500})
  }
}
