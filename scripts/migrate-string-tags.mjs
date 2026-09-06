#!/usr/bin/env node
/**
 * MIGRASI DATA: field `tags` format lama (array string) -> referensi ke dokumen `tag`.
 *
 * KENAPA SCRIPT INI ADA
 * ---------------------
 * Schema artikel sekarang mendefinisikan `tags` sebagai array of reference ke dokumen
 * `tag` (lihat src/sanity/schemas/article.ts). Tapi beberapa artikel lama di dataset
 * masih menyimpan `tags` sebagai array string biasa, contoh: ["dunia", "wni"].
 *
 * Akibatnya, saat GROQ melakukan dereference (`tags[]->`), string tersebut menghasilkan
 * `null` -- dan itulah yang dulu membuat `next build` GAGAL total dengan error
 * "Cannot read properties of null (reading 'slug')".
 *
 * Sisi aplikasi sudah diamankan (lihat array::compact di src/lib/queries.ts), jadi situs
 * tetap bisa di-build tanpa menjalankan script ini. HANYA saja, tag lama itu akan
 * "hilang" dari tampilan sampai datanya dimigrasi. Script ini yang memindahkannya.
 *
 * CARA PAKAI
 * ----------
 *   1. Dry run dulu (default, TIDAK mengubah apa pun -- cuma menampilkan rencananya):
 *
 *        node scripts/migrate-string-tags.mjs
 *
 *   2. Kalau rencananya sudah cocok, jalankan sungguhan. Butuh token dengan izin TULIS
 *      (Editor), dari sanity.io/manage -> API -> Tokens. Token baca biasa TIDAK cukup:
 *
 *        SANITY_API_WRITE_TOKEN=xxxxx node scripts/migrate-string-tags.mjs --apply
 *
 * Script ini idempotent: artikel yang tag-nya sudah berbentuk referensi dilewati.
 */

import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const APPLY = process.argv.includes('--apply')

function loadEnv() {
  const env = {...process.env}
  for (const file of ['.env.local', '.env.production']) {
    const full = path.join(rootDir, file)
    if (!fs.existsSync(full)) continue
    for (const line of fs.readFileSync(full, 'utf8').split(/\r?\n/)) {
      if (!line || line.trimStart().startsWith('#')) continue
      const i = line.indexOf('=')
      if (i === -1) continue
      const key = line.slice(0, i).trim()
      if (!env[key]) env[key] = line.slice(i + 1).trim()
    }
  }
  return env
}

const env = loadEnv()
const projectId = env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = env.NEXT_PUBLIC_SANITY_DATASET
const apiVersion = env.NEXT_PUBLIC_SANITY_API_VERSION || '2024-01-01'
const token = env.SANITY_API_WRITE_TOKEN || env.SANITY_API_READ_TOKEN

if (!projectId || !dataset) {
  console.error('NEXT_PUBLIC_SANITY_PROJECT_ID / NEXT_PUBLIC_SANITY_DATASET belum diisi.')
  process.exit(1)
}

const base = `https://${projectId}.api.sanity.io/v${apiVersion}/data`

async function query(groq) {
  const url = new URL(`${base}/query/${dataset}`)
  url.searchParams.set('query', groq)
  const res = await fetch(url, token ? {headers: {Authorization: `Bearer ${token}`}} : undefined)
  const json = await res.json()
  if (json.error) throw new Error(JSON.stringify(json.error))
  return json.result
}

async function mutate(mutations) {
  const res = await fetch(`${base}/mutate/${dataset}?returnIds=true`, {
    method: 'POST',
    headers: {'content-type': 'application/json', Authorization: `Bearer ${token}`},
    body: JSON.stringify({mutations}),
  })
  const json = await res.json()
  if (json.error) throw new Error(JSON.stringify(json.error))
  return json
}

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
}

// _key wajib unik untuk setiap elemen array di Sanity
function randomKey() {
  return Math.random().toString(36).slice(2, 14)
}

const posts = await query(`*[_type == "post" && count(tags[!(_type == "reference")]) > 0]{
  _id, title, tags
}`)

if (posts.length === 0) {
  console.log('Tidak ada artikel dengan tag format lama. Tidak ada yang perlu dimigrasi.')
  process.exit(0)
}

const existingTags = await query(`*[_type == "tag"]{_id, title, "slug": slug.current}`)
const bySlug = new Map(existingTags.map((t) => [t.slug, t]))

const tagsToCreate = new Map()
const patches = []

for (const post of posts) {
  const stringTags = (post.tags || []).filter((t) => typeof t === 'string')
  const refs = (post.tags || []).filter((t) => t && t._type === 'reference')

  for (const raw of stringTags) {
    const slug = slugify(raw)
    if (!slug) continue
    if (!bySlug.has(slug) && !tagsToCreate.has(slug)) {
      tagsToCreate.set(slug, {
        _id: `tag-${slug}`,
        _type: 'tag',
        title: raw.charAt(0).toUpperCase() + raw.slice(1),
        slug: {_type: 'slug', current: slug},
      })
    }
  }

  const newRefs = [
    ...refs,
    ...stringTags
      .map((raw) => slugify(raw))
      .filter(Boolean)
      .map((slug) => ({
        _type: 'reference',
        _ref: bySlug.get(slug)?._id ?? `tag-${slug}`,
        _key: randomKey(),
      })),
  ]

  // Buang referensi ganda ke dokumen tag yang sama
  const seen = new Set()
  const deduped = newRefs.filter((r) => (seen.has(r._ref) ? false : (seen.add(r._ref), true)))

  patches.push({patch: {id: post._id, set: {tags: deduped}}})
  console.log(`- ${post.title}`)
  console.log(`    lama : ${JSON.stringify(stringTags)}`)
  console.log(`    baru : ${deduped.map((r) => r._ref).join(', ')}`)
}

console.log(`\nTag baru yang akan dibuat: ${[...tagsToCreate.keys()].join(', ') || '(tidak ada)'}`)
console.log(`Artikel yang akan di-patch: ${patches.length}`)

if (!APPLY) {
  console.log('\nDRY RUN -- tidak ada yang diubah. Jalankan ulang dengan --apply untuk menerapkan.')
  process.exit(0)
}

if (!token) {
  console.error('\nSANITY_API_WRITE_TOKEN belum diisi -- tidak bisa menulis ke dataset.')
  process.exit(1)
}

const mutations = [
  ...[...tagsToCreate.values()].map((doc) => ({createIfNotExists: doc})),
  ...patches,
]

await mutate(mutations)
console.log('\nSelesai. Migrasi tag berhasil diterapkan.')
