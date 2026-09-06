export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatDateShort(dateString: string): string {
  return new Date(dateString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Estimasi waktu baca sederhana, asumsi kecepatan baca rata-rata 200 kata/menit.
// Dipakai untuk field body Portable Text -- diambil dulu teksnya dari tiap block.
export function estimateReadingTime(body: any[]): number {
  if (!Array.isArray(body)) return 1
  const text = body
    .filter((block) => block._type === 'block')
    .map((block) => (block.children || []).map((child: any) => child.text).join(''))
    .join(' ')
  const words = text.trim().split(/\s+/).length
  return Math.max(1, Math.ceil(words / 200))
}

// Konversi Portable Text (format JSON body artikel) jadi plain text biasa --
// dibutuhkan supaya isi artikel bisa dikirim ke Claude API (yang cuma menerima teks),
// dan untuk estimasi kata di estimateReadingTime() di atas.
export function portableTextToPlainText(blocks: any[]): string {
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter((block) => block._type === 'block')
    .map((block) => (block.children || []).map((child: any) => child.text).join(''))
    .join('\n\n')
}
