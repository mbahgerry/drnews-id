import {useCallback, useEffect, useMemo, useState, type KeyboardEvent} from 'react'
import {Autocomplete, Box, Button, Card, Flex, Spinner, Stack, Text, useToast} from '@sanity/ui'
import {set, unset, useClient, type ArrayOfObjectsInputProps} from 'sanity'

// Input kustom untuk field `tags` di artikel.
//
// MASALAH YANG DIPECAHKAN: input referensi bawaan Sanity hanya bisa MEMILIH dokumen
// tag yang SUDAH ADA. Kalau editor mau memakai tag baru, dia harus keluar dari artikel,
// buka menu "Tag", bikin dokumen baru, isi judul, klik "Generate" untuk slug, simpan,
// lalu balik lagi ke artikel. Untuk kerja redaksi yang mengejar waktu, itu terlalu lama.
//
// Dengan komponen ini: ketik nama tag -> kalau sudah ada tinggal pilih dari daftar,
// kalau belum ada klik tombol "Buat tag baru" (atau tekan Enter). Dokumen `tag` dibuat
// otomatis lengkap dengan slug-nya, lalu langsung dilampirkan ke artikel.

type TagRef = {_key: string; _type: 'reference'; _ref: string}
type TagDoc = {_id: string; title: string; slug: string | null}

// Disamakan persis dengan slugify() di scripts/migrate-string-tags.mjs supaya tag yang
// dibuat lewat Studio dan lewat script migrasi menghasilkan bentuk slug yang sama.
function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
}

// _key wajib unik untuk tiap elemen array di Sanity.
function randomKey(): string {
  return Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4)
}

export function TagsInput(props: ArrayOfObjectsInputProps) {
  const {onChange, readOnly} = props
  const value = useMemo(() => (props.value || []) as unknown as TagRef[], [props.value])

  const client = useClient({apiVersion: '2024-01-01'})
  const toast = useToast()

  const [allTags, setAllTags] = useState<TagDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  // Dipakai sebagai `key` pada Autocomplete: dinaikkan setiap kali sebuah tag
  // ditambahkan, supaya kotak pencarian otomatis kosong lagi dan siap diketik ulang.
  const [resetCount, setResetCount] = useState(0)

  const loadTags = useCallback(async () => {
    try {
      const docs = await client.fetch<TagDoc[]>(
        `*[_type == "tag"] | order(title asc){_id, title, "slug": slug.current}`,
      )
      setAllTags(docs)
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Gagal memuat daftar tag',
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setLoading(false)
    }
  }, [client, toast])

  useEffect(() => {
    loadTags()
  }, [loadTags])

  const byId = useMemo(() => new Map(allTags.map((t) => [t._id, t])), [allTags])
  const selectedIds = useMemo(() => new Set(value.map((v) => v._ref)), [value])

  const options = useMemo(
    () => allTags.filter((t) => !selectedIds.has(t._id)).map((t) => ({value: t._id, title: t.title})),
    [allTags, selectedIds],
  )

  const trimmedQuery = query.trim()
  const alreadyExists = allTags.some((t) => t.title.toLowerCase() === trimmedQuery.toLowerCase())
  const canCreate = trimmedQuery.length > 0 && !alreadyExists && slugify(trimmedQuery).length > 0

  const attach = useCallback(
    (id: string) => {
      if (selectedIds.has(id)) {
        toast.push({status: 'info', title: 'Tag itu sudah dipakai di artikel ini'})
        return
      }
      onChange(set([...value, {_key: randomKey(), _type: 'reference', _ref: id}]))
      setQuery('')
      setResetCount((n) => n + 1)
    },
    [onChange, selectedIds, toast, value],
  )

  const removeAt = useCallback(
    (key: string) => {
      const next = value.filter((v) => v._key !== key)
      // Array kosong sebaiknya di-unset, bukan disimpan sebagai [] -- supaya dokumennya
      // bersih dan defined(tags) di GROQ berperilaku seperti yang diharapkan.
      onChange(next.length > 0 ? set(next) : unset())
    },
    [onChange, value],
  )

  const createAndAttach = useCallback(async () => {
    const title = trimmedQuery
    const slug = slugify(title)
    if (!slug) {
      toast.push({status: 'warning', title: 'Nama tag itu tidak bisa dijadikan slug'})
      return
    }

    setBusy(true)
    try {
      // Cek dulu ke database, bukan cuma ke daftar yang sudah dimuat di layar --
      // bisa saja editor lain baru membuat tag yang sama beberapa detik sebelumnya.
      const existing = await client.fetch<TagDoc | null>(
        `*[_type == "tag" && (slug.current == $slug || lower(title) == lower($title))][0]{_id, title, "slug": slug.current}`,
        {slug, title},
      )

      const doc =
        existing ||
        (await client.create({
          _type: 'tag',
          title,
          slug: {_type: 'slug', current: slug},
        }))

      await loadTags()
      attach(doc._id)

      toast.push({
        status: 'success',
        title: existing ? `Tag "${existing.title}" dipakai` : `Tag baru "${title}" dibuat`,
        description: existing
          ? 'Tag dengan nama itu ternyata sudah ada, jadi yang lama yang dipakai.'
          : undefined,
      })
    } catch (err) {
      toast.push({
        status: 'error',
        title: 'Gagal membuat tag',
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setBusy(false)
    }
  }, [attach, client, loadTags, toast, trimmedQuery])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      // Enter hanya dibajak saat memang tidak ada tag yang cocok. Kalau ada,
      // biarkan Autocomplete memakai Enter untuk memilih dari daftar seperti biasa.
      if (event.key === 'Enter' && canCreate && options.length === 0 && !busy) {
        event.preventDefault()
        createAndAttach()
      }
    },
    [busy, canCreate, createAndAttach, options.length],
  )

  // Saat dokumen dikunci (misal sedang dilihat sebagai versi lama), kembalikan
  // tampilan bawaan Sanity -- tidak perlu UI pembuat tag di keadaan itu.
  if (readOnly) {
    return props.renderDefault(props)
  }

  return (
    <Stack space={3}>
      {value.length > 0 && (
        <Flex gap={2} wrap="wrap">
          {value.map((item) => {
            const doc = byId.get(item._ref)
            return (
              <Card key={item._key} padding={2} radius={2} tone={doc ? 'primary' : 'caution'} border>
                <Flex align="center" gap={2}>
                  <Text size={1}>{doc ? doc.title : loading ? 'Memuat...' : 'Tag sudah dihapus'}</Text>
                  <Button
                    mode="bleed"
                    padding={1}
                    fontSize={1}
                    text="✕"
                    title="Hapus tag ini dari artikel"
                    onClick={() => removeAt(item._key)}
                  />
                </Flex>
              </Card>
            )
          })}
        </Flex>
      )}

      <Autocomplete
        key={resetCount}
        id={`${props.id}-tag-autocomplete`}
        options={options}
        loading={loading}
        disabled={busy}
        openButton
        placeholder="Ketik nama tag -- pilih yang sudah ada, atau buat baru"
        onQueryChange={(q) => setQuery(q ?? '')}
        onSelect={attach}
        onKeyDown={handleKeyDown}
        filterOption={(q, option) => option.title.toLowerCase().includes(q.toLowerCase())}
        renderOption={(option) => (
          <Card as="button" padding={3} radius={2}>
            <Text size={1}>{option.title}</Text>
          </Card>
        )}
      />

      {canCreate && (
        <Box>
          <Button
            mode="ghost"
            tone="primary"
            fontSize={1}
            padding={3}
            disabled={busy}
            onClick={createAndAttach}
            text={busy ? 'Membuat tag...' : `+ Buat tag baru: "${trimmedQuery}"`}
          />
          {busy && (
            <Box marginTop={2}>
              <Spinner size={1} />
            </Box>
          )}
        </Box>
      )}

      {!loading && allTags.length === 0 && !canCreate && (
        <Text size={1} muted>
          Belum ada tag sama sekali. Ketik nama tag di atas untuk membuat yang pertama.
        </Text>
      )}
    </Stack>
  )
}
