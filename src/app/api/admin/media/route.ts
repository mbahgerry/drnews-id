import {readdir, stat} from 'node:fs/promises'
import path from 'node:path'
import {NextRequest, NextResponse} from 'next/server'
import {prisma} from '@/lib/prisma'
import {getCurrentUser} from '@/lib/auth'
import {UPLOAD_DIR} from '@/lib/uploads'

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

async function syncDiskFilesToDb() {
  let entries: string[] = []
  try {
    entries = await readdir(UPLOAD_DIR)
  } catch {
    return
  }

  const imageFiles = entries.filter((name) => {
    const ext = path.extname(name).toLowerCase()
    return Boolean(EXT_TO_MIME[ext]) && !name.includes('..')
  })

  if (imageFiles.length === 0) return

  const existing = await prisma.mediaItem.findMany({
    where: {filename: {in: imageFiles}},
    select: {filename: true},
  })
  const existingSet = new Set(existing.map((e) => e.filename))
  const missing = imageFiles.filter((name) => !existingSet.has(name))

  if (missing.length === 0) return

  await Promise.all(
    missing.map(async (filename) => {
      try {
        const fileStat = await stat(path.join(UPLOAD_DIR, filename))
        if (!fileStat.isFile()) return
        const ext = path.extname(filename).toLowerCase()
        await prisma.mediaItem.create({
          data: {
            filename,
            url: `/uploads/${filename}`,
            originalName: filename,
            mimeType: EXT_TO_MIME[ext] || 'image/jpeg',
            sizeBytes: fileStat.size,
            createdAt: fileStat.mtime,
          },
        })
      } catch {
        // Abaikan jika file sudah terdaftar atau gagal dibaca
      }
    }),
  )
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({message: 'Unauthorized'}, {status: 401})

  await syncDiskFilesToDb()

  const q = (req.nextUrl.searchParams.get('q') || '').trim()
  const page = Math.max(1, Number.parseInt(req.nextUrl.searchParams.get('page') || '1', 10) || 1)
  const take = 24
  const skip = (page - 1) * take

  const where = q
    ? {
        OR: [
          {filename: {contains: q, mode: 'insensitive' as const}},
          {originalName: {contains: q, mode: 'insensitive' as const}},
          {alt: {contains: q, mode: 'insensitive' as const}},
          {caption: {contains: q, mode: 'insensitive' as const}},
        ],
      }
    : {}

  const [items, total] = await Promise.all([
    prisma.mediaItem.findMany({
      where,
      orderBy: {createdAt: 'desc'},
      skip,
      take,
      include: {
        uploadedBy: {select: {name: true}},
      },
    }),
    prisma.mediaItem.count({where}),
  ])

  const urls = items.map((i) => i.url)
  const usageRows =
    urls.length > 0
      ? await prisma.article.groupBy({
          by: ['mainImageUrl'],
          where: {mainImageUrl: {in: urls}},
          _count: {id: true},
        })
      : []

  const usageMap = new Map<string, number>()
  for (const row of usageRows) {
    if (row.mainImageUrl) usageMap.set(row.mainImageUrl, row._count.id)
  }

  return NextResponse.json({
    items: items.map((item) => ({
      id: item.id,
      filename: item.filename,
      url: item.url,
      originalName: item.originalName,
      alt: item.alt,
      caption: item.caption,
      mimeType: item.mimeType,
      sizeBytes: item.sizeBytes,
      uploadedByName: item.uploadedBy?.name || null,
      uploadedById: item.uploadedById,
      usageCount: usageMap.get(item.url) || 0,
      createdAt: item.createdAt.toISOString(),
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / take)),
  })
}
