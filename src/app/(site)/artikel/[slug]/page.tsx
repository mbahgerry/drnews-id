import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import Image from 'next/image'
import Link from 'next/link'
import {getArticleBySlug} from '@/lib/db-queries'
import {getCurrentUser} from '@/lib/auth'
import {prisma} from '@/lib/prisma'
import {imageUrl} from '@/lib/sanity'
import {buildMetadata} from '@/lib/seo'
import {formatDate} from '@/lib/utils'
import {estimateHtmlReadingTime, sanitizeArticleHtml} from '@/lib/content'
import ShareButtons, {FloatingShareBar} from '@/components/ui/ShareButtons'
import RelatedArticles from '@/components/ui/RelatedArticles'
import TwitterEmbed from '@/components/ui/TwitterEmbed'
import Breadcrumb from '@/components/ui/Breadcrumb'
import JsonLd from '@/components/seo/JsonLd'

function getYoutubeEmbedUrl(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/,
  )
  return match ? `https://www.youtube.com/embed/${match[1]}` : null
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params
  const post = await getArticleBySlug(slug)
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
  const user = await getCurrentUser().catch(() => null)
  const post = await getArticleBySlug(slug, Boolean(user))

  if (!post) notFound()

  const isDraft = post.status !== 'PUBLISHED'
  if (!isDraft) {
    // Hitung jumlah baca secara ringan untuk ranking "Populer" asli.
    void prisma.article.update({
      where: {id: post._id},
      data: {viewCount: {increment: 1}},
    }).catch(() => {})
  }

  const readingTime = estimateHtmlReadingTime(post.contentHtml)
  const heroImage = imageUrl(post.mainImage, 1600, 900)
  const authorAvatar = imageUrl(post.author?.image, 96, 96)
  const youtubeUrl = post.videoEmbed ? getYoutubeEmbedUrl(post.videoEmbed) : null

  return (
    <>
      <FloatingShareBar title={post.title} />
      <main className="max-w-3xl mx-auto pt-10 pb-24 lg:py-12 px-4">
      {isDraft && (
        <div className="mb-6 bg-yellow-100 border border-yellow-400 text-yellow-800 text-sm px-4 py-2 rounded-md flex items-center justify-between gap-4">
          <span>Mode Preview Redaksi — Anda sedang melihat draft yang belum tayang.</span>
          <Link href={`/admin/artikel/${post._id}`} className="font-semibold underline shrink-0">
            Edit Artikel
          </Link>
        </div>
      )}

      <Breadcrumb
        items={[
          ...(post.category
            ? [{label: post.category.title, href: `/kategori/${post.category.slug}`}]
            : []),
          {label: post.title},
        ]}
      />

      {post.category && (
        <Link
          href={`/kategori/${post.category.slug}`}
          className="text-sm text-brand font-bold uppercase tracking-wide hover:underline"
        >
          {post.category.title}
        </Link>
      )}
      <h1 className="font-serif text-4xl md:text-5xl font-black leading-[1.08] tracking-tight mt-3 mb-4">
        {post.title}
      </h1>
      {post.excerpt && <p className="text-lg md:text-xl text-gray-600 mb-6">{post.excerpt}</p>}

      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-gray-200">
        <p className="text-sm text-gray-500">
          {post.author ? (
            <>
              Oleh{' '}
              <Link
                href={`/penulis/${post.author.slug}`}
                className="font-semibold text-gray-800 hover:text-brand"
              >
                {post.author.name}
              </Link>{' '}
              ·{' '}
            </>
          ) : null}
          {formatDate(post.publishedAt)} · {readingTime} menit baca
        </p>
        <ShareButtons title={post.title} />
      </div>

      {heroImage && (
        <Image
          src={heroImage}
          alt={post.mainImage?.alt || post.title}
          width={1600}
          height={900}
          sizes="(max-width: 768px) 100vw, 768px"
          className="mb-8 w-full h-auto"
          priority
        />
      )}

      <div
        className="prose prose-lg max-w-none prose-headings:font-serif prose-headings:font-bold prose-a:text-brand"
        dangerouslySetInnerHTML={{__html: sanitizeArticleHtml(post.contentHtml)}}
      />

      {youtubeUrl && (
        <div className="mt-8 aspect-video">
          <iframe
            className="w-full h-full rounded-md"
            src={youtubeUrl}
            title={`Video: ${post.title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {post.twitterEmbed && (
        <div className="mt-8">
          <TwitterEmbed url={post.twitterEmbed} />
        </div>
      )}

      {post.tags.length > 0 && (
        <div className="mt-8 flex gap-2 flex-wrap">
          {post.tags.map((tag) => (
            <Link
              key={tag.slug}
              href={`/tag/${tag.slug}`}
              className="text-xs uppercase tracking-wide bg-gray-100 text-gray-700 px-3 py-1 rounded-full hover:bg-brand hover:text-white transition-colors"
            >
              #{tag.title}
            </Link>
          ))}
        </div>
      )}

      {post.author?.bio && (
        <div className="mt-10 p-6 bg-gray-50 rounded-lg flex gap-4 items-start">
          {authorAvatar && (
            <Image
              src={authorAvatar}
              alt={post.author.name}
              width={48}
              height={48}
              className="rounded-full object-cover shrink-0"
            />
          )}
          <div>
            <Link href={`/penulis/${post.author.slug}`} className="font-serif font-bold hover:text-brand">
              {post.author.name}
            </Link>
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
        updatedAt={post._updatedAt}
        authorName={post.author?.name}
        authorSlug={post.author?.slug}
        slug={slug}
      />
      </main>
    </>
  )
}
