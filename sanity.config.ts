'use client'

import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './src/sanity/schemas'
import {structure} from './src/sanity/structure'
import {StudioLogo} from './src/sanity/components/Logo'
import {previewAction} from './src/sanity/actions/previewAction'
import {improveArticleAction} from './src/sanity/actions/improveArticleAction'
import {suggestTaxonomyAction} from './src/sanity/actions/suggestTaxonomyAction'
import {generateInsightAction} from './src/sanity/actions/generateInsightAction'

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET!

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export default defineConfig({
  basePath: '/studio',
  name: 'drnews-studio',
  title: 'Dataradio.id CMS',
  projectId,
  dataset,
  schema: {types: schemaTypes},
  // Menambahkan tombol "Preview" otomatis di toolbar dokumen artikel (Sanity fitur bawaan:
  // document.productionUrl). Editor tinggal klik, langsung diarahkan ke /api/draft
  // yang mengaktifkan Draft Mode Next.js dan redirect ke artikel sungguhan.
  document: {
    productionUrl: async (prev, {document}) => {
      if (document._type !== 'post') return prev
      const slug = (document as any).slug?.current
      if (!slug) return prev
      // NEXT_PUBLIC_ wajib dipakai di sini karena Studio ('use client') berjalan
      // di browser, bukan di server -- variable server-only (tanpa prefix NEXT_PUBLIC_)
      // TIDAK akan terbaca di sini. Nilai HARUS sama persis dengan SANITY_PREVIEW_SECRET
      // yang dipakai di api/draft/route.ts (lihat .env.local.example).
      const secret = process.env.NEXT_PUBLIC_SANITY_PREVIEW_SECRET || ''
      return `${siteUrl}/api/draft?secret=${secret}&slug=${slug}`
    },
    // Tombol eksplisit "Buka Preview" di toolbar dokumen -- fallback yang pasti
    // muncul, tidak bergantung pada apakah versi Studio menampilkan productionUrl
    // secara otomatis atau tidak.
    actions: (prev, context) => {
      if (context.schemaType !== 'post') return prev
      return [...prev, previewAction, improveArticleAction, suggestTaxonomyAction, generateInsightAction]
    },
  },
  plugins: [
    structureTool({structure}),
    // Vision cuma dipakai untuk testing GROQ manual (sudah kita pakai sejak awal belajar).
    // Boleh dihapus dari plugins array ini kalau nanti mau disembunyikan dari editor non-teknis.
    visionTool(),
  ],
  studio: {
    components: {
      logo: StudioLogo,
    },
  },
})
