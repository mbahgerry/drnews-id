import {defineField, defineType} from 'sanity'

// Schema baru: tag sebagai document sendiri (bukan cuma array of string di post),
// supaya bisa punya halaman /tag/[slug] sendiri dan dikelola terpisah dari editor artikel.
export const tag = defineType({
  name: 'tag',
  title: 'Tag',
  type: 'document',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 96},
      validation: (r) => r.required(),
    }),
  ],
  preview: {
    select: {title: 'title'},
  },
})
