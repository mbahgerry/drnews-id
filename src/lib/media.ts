export type MediaImage = {url: string; alt?: string} | string | null | undefined

// Mengembalikan URL gambar yang aman untuk <Image src=... />.
// Mendukung format objek {url, alt} dari PostgreSQL/Prisma maupun string URL langsung.
export function mediaUrl(source: MediaImage): string | null {
  if (!source) return null
  if (typeof source === 'string') return source.trim() || null
  if (typeof source === 'object' && typeof source.url === 'string') {
    return source.url.trim() || null
  }
  return null
}

// Pengganti ringan untuk helper imageUrl sebelumnya dari Sanity.
// Parameter width/height diterima untuk kompatibilitas pemanggil yang ada.
export function imageUrl(source: MediaImage, _width?: number, _height?: number): string | null {
  void _width
  void _height
  return mediaUrl(source)
}
