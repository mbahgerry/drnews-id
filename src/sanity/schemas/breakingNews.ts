import {defineField, defineType} from 'sanity'

// Document tunggal (singleton) untuk mengelola teks breaking news ticker di header.
// "Singleton" artinya cuma akan ada 1 dokumen jenis ini, diatur lewat structure.ts nanti.
export const breakingNews = defineType({
  name: 'breakingNews',
  title: 'Breaking News',
  type: 'document',
  fields: [
    defineField({
      name: 'isActive',
      title: 'Aktifkan Breaking News?',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'items',
      title: 'Daftar Breaking News',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'breakingItem',
          fields: [
            defineField({name: 'text', title: 'Teks', type: 'string', validation: (r) => r.required()}),
            defineField({
              name: 'link',
              title: 'Link Artikel (opsional)',
              type: 'reference',
              to: [{type: 'post'}],
            }),
          ],
          preview: {
            select: {title: 'text'},
          },
        },
      ],
    }),
  ],
})
