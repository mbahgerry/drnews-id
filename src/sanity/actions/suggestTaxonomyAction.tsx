import {useState} from 'react'
import type {DocumentActionComponent, DocumentActionProps} from 'sanity'
import {useClient, useDocumentOperation} from 'sanity'
import {Dialog, Box, Stack, Text, Button, Spinner, Flex, Badge} from '@sanity/ui'
import {useToast} from '@sanity/ui'

type PostDoc = {
  title?: string
  excerpt?: string
  body?: any[]
  category?: {_ref: string}
}

function portableTextToPlainText(blocks: any[]): string {
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter((b) => b._type === 'block')
    .map((b) => (b.children || []).map((c: any) => c.text).join(''))
    .join('\n\n')
}

type Suggestion = {category: string | null; tags: string[]}

export const suggestTaxonomyAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [applying, setApplying] = useState(false)
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const toast = useToast()
  const client = useClient({apiVersion: '2024-01-01'})
  const {patch} = useDocumentOperation(props.id, props.type)

  const doc = (props.draft || props.published) as PostDoc | null

  async function handleClick() {
    if (!doc?.title) {
      toast.push({status: 'warning', title: 'Judul artikel masih kosong'})
      return
    }
    setOpen(true)
    setLoading(true)
    setSuggestion(null)
    try {
      const [categories, tags] = await Promise.all([
        client.fetch<string[]>(`*[_type == "category"].title`),
        client.fetch<string[]>(`*[_type == "tag"].title`),
      ])

      const res = await fetch('/api/ai/suggest-taxonomy', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          title: doc.title,
          excerpt: doc.excerpt,
          bodyText: portableTextToPlainText(doc.body || []),
          existingCategories: categories,
          existingTags: tags,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      setSuggestion(data)
    } catch (err: any) {
      toast.push({status: 'error', title: 'Gagal memanggil AI', description: err.message})
      setOpen(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleApply() {
    if (!suggestion) return
    setApplying(true)
    try {
      const patches: any[] = []

      if (suggestion.category) {
        const categoryDoc = await client.fetch<{_id: string} | null>(
          `*[_type == "category" && title == $title][0]{_id}`,
          {title: suggestion.category},
        )
        if (categoryDoc) {
          patches.push({
            set: {category: {_type: 'reference', _ref: categoryDoc._id}},
          })
        }
      }

      if (suggestion.tags?.length > 0) {
        const tagDocs = await client.fetch<{_id: string}[]>(`*[_type == "tag" && title in $titles]{_id}`, {
          titles: suggestion.tags,
        })
        patches.push({
          set: {
            tags: tagDocs.map((t) => ({_type: 'reference', _ref: t._id, _key: t._id})),
          },
        })
      }

      if (patches.length === 0) {
        toast.push({status: 'warning', title: 'Tidak ada saran yang bisa diterapkan'})
        return
      }

      patch.execute(patches)
      toast.push({status: 'success', title: 'Kategori & tag berhasil diterapkan'})
      setOpen(false)
    } catch (err: any) {
      toast.push({status: 'error', title: 'Gagal menerapkan saran', description: err.message})
    } finally {
      setApplying(false)
    }
  }

  return {
    label: 'Saran Kategori & Tag (AI)',
    icon: () => '🏷️',
    onHandle: handleClick,
    dialog: open && {
      type: 'dialog',
      onClose: () => setOpen(false),
      header: 'Saran Kategori & Tag dari AI',
      content: (
        <Box padding={4}>
          {loading ? (
            <Stack space={3}>
              <Spinner />
              <Text muted size={1}>
                Menganalisis dan mencocokkan dengan kategori/tag yang ada...
              </Text>
            </Stack>
          ) : suggestion ? (
            <Stack space={4}>
              <Stack space={2}>
                <Text size={1} weight="semibold">
                  Kategori disarankan:
                </Text>
                <Text size={2}>{suggestion.category || '(Tidak ada yang cukup cocok)'}</Text>
              </Stack>
              <Stack space={2}>
                <Text size={1} weight="semibold">
                  Tag disarankan:
                </Text>
                <Flex gap={2} wrap="wrap">
                  {suggestion.tags?.length > 0 ? (
                    suggestion.tags.map((t) => <Badge key={t}>{t}</Badge>)
                  ) : (
                    <Text size={2} muted>
                      (Tidak ada yang cukup cocok)
                    </Text>
                  )}
                </Flex>
              </Stack>
              <Text size={1} muted>
                Klik &quot;Terapkan&quot; untuk langsung mengisi field Kategori & Tags artikel ini.
                Tag lama yang sudah ada akan DITIMPA oleh hasil AI ini.
              </Text>
              <Button text="Terapkan" tone="positive" loading={applying} onClick={handleApply} />
            </Stack>
          ) : null}
        </Box>
      ),
    },
  }
}
