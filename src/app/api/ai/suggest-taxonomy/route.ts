import {NextRequest, NextResponse} from 'next/server'
import {callClaude} from '@/lib/anthropic'

// Dipanggil dari Studio (custom document action "Saran Kategori & Tag").
// AI HANYA boleh memilih dari daftar kategori/tag yang SUDAH ADA (dikirim dari Studio) --
// sengaja tidak dibiarkan bikin nama baru bebas, supaya taksonomi situs tetap rapi
// dan tidak ada tag "kembar" dengan penulisan berbeda-beda dari hasil AI.
export async function POST(req: NextRequest) {
  try {
    const {title, excerpt, bodyText, existingCategories, existingTags} = await req.json()

    if (!Array.isArray(existingCategories) || !Array.isArray(existingTags)) {
      return NextResponse.json({message: 'Daftar kategori/tag tidak valid'}, {status: 400})
    }

    const system = `Kamu adalah editor yang bertugas mengkategorikan artikel berita.
Kamu HANYA boleh memilih dari daftar kategori dan tag yang diberikan -- JANGAN membuat nama baru.
Balas HANYA dalam format JSON valid, tanpa markdown code fence, tanpa penjelasan tambahan, persis seperti ini:
{"category": "nama kategori dari daftar, atau null kalau tidak ada yang cocok", "tags": ["tag1", "tag2"]}
Pilih maksimal 3 tag yang paling relevan dari daftar. Kalau tidak ada kategori/tag yang cukup relevan, kembalikan array/null kosong -- jangan memaksakan.`

    const userMessage = `Daftar kategori yang tersedia: ${existingCategories.join(', ')}
Daftar tag yang tersedia: ${existingTags.join(', ')}

Judul artikel: ${title || '(tanpa judul)'}
Ringkasan: ${excerpt || '(tanpa ringkasan)'}
Isi artikel (potongan awal): ${(bodyText || '').slice(0, 1500)}`

    const raw = await callClaude(system, userMessage, 300)

    let parsed: {category: string | null; tags: string[]}
    try {
      // Jaga-jaga kalau Claude tetap membungkus jawaban dengan ```json ... ``` meskipun sudah diminta tidak
      const cleaned = raw.replace(/```json|```/g, '').trim()
      parsed = JSON.parse(cleaned)
    } catch {
      return NextResponse.json({message: 'AI memberi jawaban yang tidak bisa dibaca, coba lagi'}, {status: 502})
    }

    return NextResponse.json(parsed)
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({message: err.message || 'Terjadi kesalahan saat memanggil AI'}, {status: 500})
  }
}
