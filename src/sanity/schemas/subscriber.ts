import {defineField, defineType} from 'sanity'

// Penampung alamat email dari form Newsletter di homepage.
// Diisi otomatis oleh /api/newsletter -- editor tidak perlu (dan sebaiknya tidak)
// menambah dokumen jenis ini secara manual dari Studio.
export const subscriber = defineType({
  name: 'subscriber',
  title: 'Pelanggan Newsletter',
  type: 'document',
  // readOnly: data ini datang dari pengunjung, bukan dari redaksi. Editor tetap bisa
  // melihat & menghapus, tapi tidak bisa mengarang/mengubah isinya.
  readOnly: true,
  fields: [
    defineField({name: 'email', title: 'Email', type: 'string'}),
    defineField({name: 'subscribedAt', title: 'Tanggal Daftar', type: 'datetime'}),
    defineField({
      name: 'source',
      title: 'Sumber',
      type: 'string',
      description: 'Halaman tempat pengunjung mendaftar',
    }),
  ],
  orderings: [
    {
      title: 'Terbaru',
      name: 'subscribedAtDesc',
      by: [{field: 'subscribedAt', direction: 'desc'}],
    },
  ],
  preview: {
    select: {title: 'email', subtitle: 'subscribedAt'},
  },
})
