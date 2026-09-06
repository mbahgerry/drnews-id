import {useState} from 'react'
import type {DocumentActionComponent, DocumentActionProps} from 'sanity'
import {useToast} from '@sanity/ui'
import {Dialog, Box, Stack, Text, Button, Spinner} from '@sanity/ui'

type PostDoc = {
  title?: string
  excerpt?: string
  body?: any[]
}

// Konversi Portable Text ke plain text -- disalin langsung di sini (bukan impor dari
// src/lib/utils.ts) supaya file action ini tetap ringan dan tidak menarik dependency
// lain yang tidak perlu ke dalam bundle Studio.
function portableTextToPlainText(blocks: any[]): string {
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter((b) => b._type === 'block')
    .map((b) => (b.children || []).map((c: any) => c.text).join(''))
    .join('\n\n')
}

export const improveArticleAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<string | null>(null)
  const toast = useToast()

  const doc = (props.draft || props.published) as PostDoc | null

  async function handleClick() {
    if (!doc?.body) {
      toast.push({status: 'warning', title: 'Isi artikel (body) masih kosong'})
      return
    }
    setOpen(true)
    setLoading(true)
    setSuggestions(null)
    try {
      const res = await fetch('/api/ai/improve', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          title: doc.title,
          excerpt: doc.excerpt,
          bodyText: portableTextToPlainText(doc.body),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      setSuggestions(data.suggestions)
    } catch (err: any) {
      toast.push({status: 'error', title: 'Gagal memanggil AI', description: err.message})
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }

  function handleCopy() {
    if (suggestions) {
      navigator.clipboard.writeText(suggestions)
      toast.push({status: 'success', title: 'Tersalin ke clipboard'})
    }
  }

  return {
    label: 'Perbaiki dengan AI',
    icon: () => '✨',
    onHandle: handleClick,
    dialog: open && {
      type: 'dialog',
      onClose: () => setOpen(false),
      header: 'Saran Perbaikan dari AI',
      content: (
        <Box padding={4}>
          {loading ? (
            <Stack space={3}>
              <Spinner />
              <Text muted size={1}>
                Menganalisis artikel...
              </Text>
            </Stack>
          ) : (
            <Stack space={4}>
              <Text size={1} style={{whiteSpace: 'pre-wrap'}}>
                {suggestions}
              </Text>
              <Text size={1} muted>
                Ini cuma saran -- terapkan bagian yang menurut Mbah relevan secara manual ke naskah.
              </Text>
              <Button text="Salin ke Clipboard" tone="primary" onClick={handleCopy} />
            </Stack>
          )}
        </Box>
      ),
    },
  }
}
