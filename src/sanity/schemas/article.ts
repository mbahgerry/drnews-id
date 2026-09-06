import {defineField, defineType} from 'sanity'
import {TagsInput} from '../components/TagsInput'

// PENTING: name tetap 'post' (bukan 'article') supaya seluruh artikel yang sudah
// Mbah input sebelumnya di Studio lama tetap terbaca. Nama file boleh 'article.ts'
// untuk keterbacaan kode, tapi identitas _type di database TIDAK berubah.
export const article = defineType({
  name: 'post',
  title: 'Artikel',
  type: 'document',
  groups: [
    {name: 'content', title: 'Konten', default: true},
    {name: 'media', title: 'Media'},
    {name: 'seo', title: 'SEO'},
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Judul',
      type: 'string',
      group: 'content',
      validation: (r) => r.required().min(10).max(150),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'content',
      options: {source: 'title', maxLength: 96},
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'isHeadline',
      title: 'Jadikan Headline?',
      type: 'boolean',
      group: 'content',
      description: 'Aktifkan kalau artikel ini mau ditampilkan sebagai headline utama di homepage',
      initialValue: false,
    }),
    defineField({
      name: 'isTrending',
      title: 'Tampilkan di "Sedang Tren"?',
      type: 'boolean',
      group: 'content',
      description: 'Aktifkan supaya artikel ini muncul di section "Berita dan Wawasan yang Sedang Tren" di homepage',
      initialValue: false,
    }),
    defineField({
      name: 'aiInsight',
      title: 'Insight AI',
      type: 'text',
      group: 'content',
      description:
        'Kalimat insight singkat yang tampil di section "Sedang Tren" (kenapa artikel ini penting/menarik). Generate otomatis lewat tombol "Buat Insight AI", atau tulis manual.',
      rows: 3,
      validation: (r) => r.max(200),
    }),
    defineField({
      name: 'category',
      title: 'Kategori',
      type: 'reference',
      group: 'content',
      to: [{type: 'category'}],
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'author',
      title: 'Penulis',
      type: 'reference',
      group: 'content',
      to: [{type: 'author'}],
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'tags',
      title: 'Tags',
      type: 'array',
      group: 'content',
      of: [{type: 'reference', to: [{type: 'tag'}]}],
      description:
        'Ketik nama tag. Kalau sudah ada, pilih dari daftar yang muncul. Kalau belum ada, klik "Buat tag baru" (atau tekan Enter) -- dokumen tag-nya dibuat otomatis lengkap dengan slug.',
      // Input bawaan Sanity hanya bisa MEMILIH tag yang sudah ada; membuat tag baru
      // berarti keluar dulu ke menu Tag. TagsInput menggabungkan keduanya jadi satu
      // kotak ketik. Lihat src/sanity/components/TagsInput.tsx.
      components: {input: TagsInput},
    }),
    defineField({
      name: 'publishedAt',
      title: 'Tanggal Terbit',
      type: 'datetime',
      group: 'content',
      initialValue: () => new Date().toISOString(),
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'excerpt',
      title: 'Ringkasan (Excerpt)',
      type: 'text',
      group: 'content',
      description: 'Ringkasan singkat untuk preview & fallback meta description SEO',
      validation: (r) => r.required().max(300),
    }),
    defineField({
      name: 'mainImage',
      title: 'Gambar Utama',
      type: 'image',
      group: 'media',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt Text',
          type: 'string',
          description: 'Deskripsi gambar untuk aksesibilitas & SEO gambar',
        }),
      ],
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'body',
      title: 'Isi Artikel',
      type: 'array',
      group: 'content',
      of: [
        {type: 'block'},
        {type: 'image', options: {hotspot: true}, fields: [{name: 'alt', title: 'Alt Text', type: 'string'}]},
      ],
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'videoEmbed',
      title: 'Video Embed URL',
      type: 'url',
      group: 'media',
      description: 'Link YouTube atau video lainnya',
    }),
    defineField({
      name: 'twitterEmbed',
      title: 'Twitter/X Embed URL',
      type: 'url',
      group: 'media',
      description: 'Link tweet yang mau di-embed',
    }),
    defineField({
      name: 'relatedArticles',
      title: 'Artikel Terkait',
      type: 'array',
      group: 'content',
      of: [{type: 'reference', to: [{type: 'post'}]}],
      validation: (r) => r.max(4),
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'object',
      group: 'seo',
      fields: [
        defineField({
          name: 'metaTitle',
          title: 'Meta Title',
          type: 'string',
          description: 'Kosongkan untuk pakai judul artikel secara otomatis',
          validation: (r) => r.max(70),
        }),
        defineField({
          name: 'metaDescription',
          title: 'Meta Description',
          type: 'text',
          description: 'Kosongkan untuk pakai excerpt secara otomatis',
          validation: (r) => r.max(160),
        }),
        defineField({
          name: 'noIndex',
          title: 'Sembunyikan dari Google? (noindex)',
          type: 'boolean',
          initialValue: false,
        }),
      ],
    }),
  ],
  preview: {
    select: {title: 'title', media: 'mainImage', subtitle: 'category.title'},
  },
})
