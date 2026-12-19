// Kumpulan semua GROQ query di satu tempat, supaya mudah dicari & dirawat.
// Fragment (potongan projection yang dipakai berulang) ditaruh di atas sebagai konstanta string.
//
// CATATAN PENTING soal `array::compact(...)`:
// Setiap kali kita melakukan dereference array referensi (`field[]->`), Sanity akan
// mengembalikan `null` untuk elemen yang referensinya sudah tidak valid -- misalnya
// dokumen tujuan sudah dihapus, ATAU datanya masih format lama (contoh nyata di dataset
// ini: field `tags` beberapa artikel lama masih berupa array string biasa, bukan
// referensi ke dokumen `tag`). Kalau `null` itu dibiarkan lolos ke komponen React,
// build langsung gagal (`Cannot read properties of null`). `array::compact()` membuang
// elemen null tersebut di sisi server, jadi frontend selalu menerima array yang bersih.
//
// Filter tambahan `[defined(slug)]` menutup celah kedua: `array::compact()` cuma membuang
// elemen yang seluruhnya null, BUKAN objek yang slug-nya kosong. Dokumen tag/artikel tanpa
// slug akan lolos sebagai `{title: "...", slug: null}` dan menghasilkan tautan rusak
// `/tag/undefined`. Dengan filter ini, yang tidak punya slug ikut dibuang.

const articleCardFields = /* groq */ `
  _id,
  title,
  "slug": slug.current,
  excerpt,
  mainImage,
  publishedAt,
  author->{name, "slug": slug.current},
  category->{title, "slug": slug.current}
`

export const CATEGORIES_QUERY = /* groq */ `
  *[_type == "category"] | order(title asc){
    title,
    "slug": slug.current
  }
`

// Query ringan khusus untuk ticker Breaking News di Header. Header dirender di SETIAP
// halaman, jadi sengaja dipisah dari HOMEPAGE_QUERY -- sebelumnya Header ikut menarik
// seluruh data homepage (headline + semua kategori + semua artikelnya) cuma untuk
// mengambil beberapa baris teks ticker.
export const BREAKING_NEWS_QUERY = /* groq */ `
  *[_type == "breakingNews" && isActive == true][0]{
    items[]{
      _key,
      text,
      "link": link->slug.current
    }
  }
`

// Kategori mengambil 7 artikel (bukan 6) supaya setelah artikel headline dibuang
// di sisi halaman, jumlah yang tersisa tetap cukup untuk mengisi kolom.
export const HOMEPAGE_QUERY = /* groq */ `{
  "headline": *[_type == "post" && isHeadline == true] | order(publishedAt desc)[0]{
    ${articleCardFields}
  },
  "latestPosts": *[_type == "post"] | order(publishedAt desc)[0...6]{
    ${articleCardFields}
  },
  "categories": *[_type == "category"] | order(title asc){
    title,
    "slug": slug.current,
    "posts": *[_type == "post" && references(^._id)] | order(publishedAt desc)[0...7]{
      ${articleCardFields}
    }
  }
}`

export const ALL_POSTS_QUERY = /* groq */ `
  *[_type == "post"] | order(publishedAt desc) [$start...$end]{
    ${articleCardFields}
  }
`

export const ALL_POSTS_COUNT_QUERY = /* groq */ `
  count(*[_type == "post"])
`

export const POST_QUERY = /* groq */ `
  *[_type == "post" && slug.current == $slug][0]{
    _id,
    title,
    publishedAt,
    _updatedAt,
    excerpt,
    mainImage,
    body,
    videoEmbed,
    twitterEmbed,
    category->{title, "slug": slug.current},
    author->{name, "slug": slug.current, image, bio},
    "tags": array::compact(tags[]->{title, "slug": slug.current})[defined(slug)],
    seo,
    "relatedArticles": array::compact(relatedArticles[]->{
      ${articleCardFields}
    })[defined(slug)]
  }
`

// Dipakai generateStaticParams (build time) & sitemap -- cuma ambil slug, hemat bandwidth
export const ALL_POST_SLUGS_QUERY = /* groq */ `
  *[_type == "post" && defined(slug.current)]{
    "slug": slug.current,
    "updatedAt": _updatedAt
  }
`

export const ALL_TAG_SLUGS_QUERY = /* groq */ `
  *[_type == "tag" && defined(slug.current)]{
    "slug": slug.current
  }
`

export const ALL_AUTHOR_SLUGS_QUERY = /* groq */ `
  *[_type == "author" && defined(slug.current)]{
    "slug": slug.current
  }
`

export const CATEGORY_POSTS_QUERY = /* groq */ `{
  "category": *[_type == "category" && slug.current == $slug][0]{ title },
  "posts": *[_type == "post" && references(*[_type == "category" && slug.current == $slug]._id)]
    | order(publishedAt desc){
      ${articleCardFields}
    }
}`

export const AUTHOR_POSTS_QUERY = /* groq */ `{
  "author": *[_type == "author" && slug.current == $slug][0]{ name, bio, image },
  "posts": *[_type == "post" && references(*[_type == "author" && slug.current == $slug]._id)]
    | order(publishedAt desc){
      ${articleCardFields}
    }
}`

export const TAG_POSTS_QUERY = /* groq */ `{
  "tag": *[_type == "tag" && slug.current == $slug][0]{ title },
  "posts": *[_type == "post" && references(*[_type == "tag" && slug.current == $slug]._id)]
    | order(publishedAt desc){
      ${articleCardFields}
    }
}`

// Dipakai untuk section "Trending" -- proxy sederhana: artikel terbaru lintas kategori.
// Kalau nanti mau trending sungguhan (berdasar jumlah view), perlu sistem analytics terpisah.
export const TRENDING_POSTS_QUERY = /* groq */ `
  *[_type == "post"] | order(publishedAt desc)[0...5]{
    ${articleCardFields}
  }
`

export const TRENDING_INSIGHTS_QUERY = /* groq */ `
  *[_type == "post" && isTrending == true && defined(aiInsight)] | order(publishedAt desc)[0...4]{
    ${articleCardFields},
    aiInsight
  }
`

export const SEARCH_POSTS_QUERY = /* groq */ `
  *[_type == "post" && (title match $q + "*" || excerpt match $q + "*")] | order(publishedAt desc)[0...20]{
    ${articleCardFields}
  }
`
