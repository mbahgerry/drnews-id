import {NextRequest, NextResponse} from 'next/server'
import {callAI} from '@/lib/ai'
import {guardAiRequest, capText} from '@/lib/api-guard'

// Dipanggil dari Studio atau panel /admin ("Saran Kategori & Tag").
// AI HANYA boleh memilih dari daftar kategori/tag yang SUDAH ADA.
export async function POST(req: NextRequest) {
  const blocked = guardAiRequest(req)
  if (blocked) return NextResponse.json({message: blocked.message}, {status: blocked.status})

  try {
    const payload = await req.json()
    const title = capText(payload?.title, 300)
    const excerpt = capText(payload?.excerpt, 1000)
    const bodyText = capText(payload?.bodyText)
    const {existingCategories, existingTags} = payload || {}

    if (!Array.isArray(existingCategories) || !Array.isArray(existingTags)) {
      return NextResponse.json({message: 'Daftar kategori/tag tidak valid'}, {status: 400})
    }

    const system = `Kamu adalah editor yang bertugas mengkategorikan artikel berita.
Kamu HANYA boleh memilih dari daftar kategori dan tag yang diberikan -- JANGAN membuat nama baru.
Balas HANYA dalam format JSON valid, tanpa markdown code fence, tanpa penjelasan tambahan, persis seperti ini:
{"category": "nama kategori dari daftar, atau null kalau tidak ada yang cocok", "tags": ["tag1", "tag2"]}
Pilih maksimal 3 tag yang paling relevan dari daftar. Kalau tidak ada kategori/tag yang cukup relevan, kembalikan array/null kosong -- jangan memaksakan.`

    const categoryList = existingCategories.filter((c: unknown) => typeof c === 'string').slice(0, 100)
    const tagList = existingTags.filter((t: unknown) => typeof t === 'string').slice(0, 300)

    const userMessage = `Daftar kategori yang tersedia: ${categoryList.join(', ')}
Daftar tag yang tersedia: ${tagList.join(', ')}

Judul artikel: ${title || '(tanpa judul)'}
Ringkasan: ${excerpt || '(tanpa ringkasan)'}
Isi artikel (potongan awal): ${bodyText.slice(0, 1500)}`

    const {text: raw, provider} = await callAI(system, userMessage, 300, payload?.provider)

    let parsed: {category: string | null; tags: string[]}
    try {
      const cleaned = raw.replace(/```json|```/g, '').trim()
      parsed = JSON.parse(cleaned)
    } catch {
      return NextResponse.json({message: 'AI memberi jawaban yang tidak bisa dibaca, coba lagi'}, {status: 502})
    }

    const category =
      typeof parsed?.category === 'string' && categoryList.includes(parsed.category)
        ? parsed.category
        : null
    const tags = Array.isArray(parsed?.tags)
      ? parsed.tags.filter((t: unknown): t is string => typeof t === 'string' && tagList.includes(t)).slice(0, 3)
      : []

    return NextResponse.json({category, tags, provider})
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({message: err.message || 'Terjadi kesalahan saat memanggil AI'}, {status: 500})
  }
}
