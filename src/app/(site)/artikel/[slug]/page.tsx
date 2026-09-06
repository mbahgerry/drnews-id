import {draftMode} from 'next/headers'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {PortableText} from '@portabletext/react'
import Image from 'next/image'
import Link from 'next/link'
import {getClient, urlFor, client} from '@/lib/sanity'
import {POST_QUERY, ALL_POST_SLUGS_QUERY} from '@/lib/queries'
import {buildMetadata} from '@/lib/seo'
import {formatDate, estimateReadingTime} from '@/lib/utils'
import ShareButtons from '@/components/ui/ShareButtons'
import RelatedArticles from '@/components/ui/RelatedArticles'
import TwitterEmbed from '@/components/ui/TwitterEmbed'
import JsonLd from '@/components/seo/JsonLd'
import type {ArticleDetail} from '@/types'

function getYoutubeEmbedUrl(url: string): string {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([^&]+)/)
  const videoId = match ? match[1] : ''
  return `https://www.youtube.com/embed/${videoId}`
}

// SSG: saat `next build`, Next.js generate halaman statis untuk SETIAP slug artikel
// yang ada di Sanity pada saat itu -- jauh lebih cepat diakses pengunjung dibanding
// selalu fetch on-demand. Artikel baru yang dibuat SETELAH build tetap bisa diakses
// (Next.js generate on-the-fly sekali, lalu cache), berkat kombinasi dengan ISR di bawah.
export async function generateStaticParams() {
  const posts: {slug: string}[] = await client.fetch(ALL_POST_SLUGS_QUERY)
  return posts.map((p) => ({slug: p.slug}))
}

export const revalidate = 60

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params
  const post: ArticleDetail = await client.fetch(POST_QUERY, {slug})
  if (!post) return {}
  return buildMetadata({
    title: post.title,
    excerpt: post.excerpt,
    mainImage: post.mainImage,
    slug,
    path: 'artikel',
    seo: post.seo,
  })
}

export default async function ArticleDetailPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params
  const {isEnabled: isDraft} = await draftMode()

  // Kalau Draft Mode aktif (editor sedang preview draft dari Studio), pakai previewClient
  // yang bisa baca dokumen belum-publish. Kalau tidak, pakai client biasa (published only).
  const post: ArticleDetail = await getClient(isDraft).fetch(POST_QUERY, {slug})

  if (!post) notFound()

  const readingTime = estimateReadingTime(post.body)

  return (
    <main className="max-w-3xl mx-auto py-12 px-4">
      {isDraft && (
        <div className="mb-6 bg-yellow-100 border border-yellow-400 text-yellow-800 text-sm px-4 py-2 rounded-md flex items-center justify-between gap-4">
          <span>Mode Preview aktif — Mbah sedang melihat draft yang belum dipublish.</span>
          <a href="/api/disable-draft" className="font-semibold underline shrink-0">
            Keluar dari Preview
          </a>
        </div>
      )}

      {post.category && (
        <Link
          href={`/kategori/${post.category.slug}`}
          className="text-sm text-brand font-bold uppercase tracking-wide hover:underline"
        >
          {post.category.title}
        </Link>
      )}
      <h1 className="font-serif text-4xl md:text-6xl font-black leading-[1.05] tracking-tight mt-3 mb-4">
        {post.title}
      </h1>
      <p className="text-lg md:text-xl text-gray-600 mb-6">{post.excerpt}</p>

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-gray-200">
        <p className="text-sm text-gray-500">
          Oleh <span className="font-semibold text-gray-800">{post.author?.name}</span> ·{' '}
          {formatDate(post.publishedAt)} · {readingTime} menit baca
        </p>
        <ShareButtons title={post.title} />
      </div>

      {post.mainImage && (
        <Image
          src={urlFor(post.mainImage).width(1600).height(900).url()}
          alt={post.mainImage.alt || post.title}
          width={1600}
          height={900}
          className="mb-8 w-full h-auto"
          priority
        />
      )}

      <div className="prose prose-lg max-w-none prose-headings:font-serif prose-headings:font-bold">
        <PortableText value={post.body} />
      </div>

      {post.videoEmbed && (
        <div className="mt-8 aspect-video">
          <iframe
            className="w-full h-full rounded-md"
            src={getYoutubeEmbedUrl(post.videoEmbed)}
            title="Video"
            allowFullScreen
          />
        </div>
      )}

      {post.twitterEmbed && (
        <div className="mt-8">
          <TwitterEmbed url={post.twitterEmbed} />
        </div>
      )}

      {post.tags?.length > 0 && (
        <div className="mt-8 flex gap-2 flex-wrap">
          {post.tags.map((tag) => (
            <Link
              key={tag.slug}
              href={`/tag/${tag.slug}`}
              className="text-xs uppercase tracking-wide bg-gray-100 text-gray-700 px-3 py-1 rounded-full hover:bg-brand hover:text-white"
            >
              #{tag.title}
            </Link>
          ))}
        </div>
      )}

      {post.author?.bio && (
        <div className="mt-10 p-6 bg-gray-50 rounded-lg flex gap-4 items-start">
          <div>
            <p className="font-serif font-bold">{post.author.name}</p>
            <p className="text-sm text-gray-600 mt-1">{post.author.bio}</p>
          </div>
        </div>
      )}

      <RelatedArticles articles={post.relatedArticles} />

      <JsonLd
        title={post.title}
        excerpt={post.excerpt}
        mainImage={post.mainImage}
        publishedAt={post.publishedAt}
        authorName={post.author?.name}
        slug={slug}
      />
    </main>
  )
}
