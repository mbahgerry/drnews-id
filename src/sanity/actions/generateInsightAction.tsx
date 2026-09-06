import {useState} from 'react'
import type {DocumentActionComponent, DocumentActionProps} from 'sanity'
import {useDocumentOperation} from 'sanity'
import {useToast} from '@sanity/ui'

type PostDoc = {
  title?: string
  excerpt?: string
  body?: any[]
}

function portableTextToPlainText(blocks: any[]): string {
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter((b) => b._type === 'block')
    .map((b) => (b.children || []).map((c: any) => c.text).join(''))
    .join('\n\n')
}

// Beda dari 2 action sebelumnya -- action ini TIDAK pakai dialog konfirmasi.
// Begitu diklik, langsung generate insight dan LANGSUNG isi field `aiInsight`
// (patch langsung, karena risikonya rendah -- cuma satu field teks, gampang
// diedit ulang manual atau di-generate ulang kalau editor tidak suka hasilnya).
export const generateInsightAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const [loading, setLoading] = useState(false)
  const toast = useToast()
  const {patch} = useDocumentOperation(props.id, props.type)

  const doc = (props.draft || props.published) as PostDoc | null

  async function handleClick() {
    if (!doc?.title) {
      toast.push({status: 'warning', title: 'Judul artikel masih kosong'})
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/ai/insight', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          title: doc.title,
          excerpt: doc.excerpt,
          bodyText: portableTextToPlainText(doc.body || []),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)

      patch.execute([{set: {aiInsight: data.insight}}])
      toast.push({
        status: 'success',
        title: 'Insight berhasil dibuat',
        description: 'Cek field "Insight AI", edit dulu kalau perlu sebelum publish.',
      })
    } catch (err: any) {
      toast.push({status: 'error', title: 'Gagal memanggil AI', description: err.message})
    } finally {
      setLoading(false)
    }
  }

  return {
    label: loading ? 'Membuat Insight...' : 'Buat Insight AI',
    icon: () => '💡',
    disabled: loading,
    onHandle: handleClick,
  }
}
