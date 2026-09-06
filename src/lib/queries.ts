// Kumpulan semua GROQ query di satu tempat, supaya mudah dicari & dirawat.
// Fragment (potongan projection yang dipakai berulang) ditaruh di atas sebagai konstanta string.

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

export const HOMEPAGE_QUERY = /* groq */ `{
  "headline": *[_type == "post" && isHeadline == true] | order(publishedAt desc)[0]{
    ${articleCardFields}
  },
  "categories": *[_type == "category"] | order(title asc){
    title,
    "slug": slug.current,
    "posts": *[_type == "post" && references(^._id) && isHeadline != true] | order(publishedAt desc)[0...6]{
      ${articleCardFields}
    }
  },
  "breakingNews": *[_type == "breakingNews" && isActive == true][0]{
    items[]{
      text,
      "link": link->slug.current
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
    excerpt,
    mainImage,
    body,
    videoEmbed,
    twitterEmbed,
    category->{title, "slug": slug.current},
    author->{name, "slug": slug.current, image, bio},
    tags[]->{title, "slug": slug.current},
    seo,
    "relatedArticles": relatedArticles[]->{
      ${articleCardFields}
    }
  }
`

// Dipakai generateStaticParams (build time) & sitemap -- cuma ambil slug, hemat bandwidth
export const ALL_POST_SLUGS_QUERY = /* groq */ `
  *[_type == "post" && defined(slug.current)]{
    "slug": slug.current,
    "updatedAt": _updatedAt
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
