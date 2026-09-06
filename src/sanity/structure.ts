import type {StructureResolver} from 'sanity/structure'

// Desk structure kustom: mengatur urutan menu di sidebar Studio,
// dan menjadikan "Breaking News" sebagai singleton (cuma 1 dokumen, tanpa tombol "Create new").
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Konten')
    .items([
      S.documentTypeListItem('post').title('Artikel'),
      S.documentTypeListItem('category').title('Kategori'),
      S.documentTypeListItem('author').title('Penulis'),
      S.documentTypeListItem('tag').title('Tag'),
      S.divider(),
      S.documentTypeListItem('subscriber').title('Pelanggan Newsletter'),
      S.listItem()
        .title('Breaking News')
        .child(
          S.document()
            .schemaType('breakingNews')
            .documentId('breakingNews-singleton'),
        ),
    ])
