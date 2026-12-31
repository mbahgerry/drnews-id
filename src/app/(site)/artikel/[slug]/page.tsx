import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import Image from 'next/image'
import Link from 'next/link'
import {getArticleBySlug} from '@/lib/db-queries'
import {getCurrentUser} from '@/lib/auth'
import {imageUrl} from '@/lib/media'
import {buildMetadata} from '@/lib/seo'
import {formatDate} from '@/lib/utils'
import {estimateHtmlReadingTime, sanitizeArticleHtml, stripHtml} from '@/lib/content'
import ShareButtons, {FloatingShareBar} from '@/components/ui/ShareButtons'
import RelatedArticles from '@/components/ui/RelatedArticles'
import TwitterEmbed from '@/components/ui/TwitterEmbed'
import Breadcrumb from '@/components/ui/Breadcrumb'
import JsonLd from '@/components/seo/JsonLd'
import ViewTracker from '@/components/ui/ViewTracker'
import ArticleEngagement from '@/components/ui/ArticleEngagement'
import ArticleSummaryBox from '@/components/ui/ArticleSummaryBox'
import ArticleAudioPlayer from '@/components/ui/ArticleAudioPlayer'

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

  const isLiveScheduled =
    post.status === 'SCHEDULED' && new Date(post.publishedAt).getTime() <= Date.now()
  const isDraft = post.status !== 'PUBLISHED' && !isLiveScheduled

  const readingTime = estimateHtmlReadingTime(post.contentHtml)
  const heroImage = imageUrl(post.mainImage, 1600, 900)
  const authorAvatar = imageUrl(post.author?.image, 96, 96)
  const youtubeUrl = post.videoEmbed ? getYoutubeEmbedUrl(post.videoEmbed) : null

  // Bersihkan prefix "Dataradio.id|" & hindari menampilkan ringkasan yang sama persis
  // dengan paragraf pembuka isi berita (umum terjadi pada artikel impor WordPress),
  // supaya di HP pembaca tidak membaca paragraf yang sama 2x dan foto langsung terlihat.
  const cleanedExcerpt = (post.excerpt || '')
    .replace(/^(?:dataradio\.id|dr\s*news)\s*[|–—:-]\s*/i, '')
    .trim()
  const bodyPlainStart = stripHtml(post.contentHtml || '')
    .replace(/^(?:dataradio\.id|dr\s*news)\s*[|–—:-]\s*/i, '')
    .trim()
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48)
  const showExcerpt = Boolean(
    cleanedExcerpt && (!bodyPlainStart || norm(cleanedExcerpt) !== norm(bodyPlainStart)),
  )

  return (
    <>
      {!isDraft && <ViewTracker articleId={post._id} />}
      <FloatingShareBar title={post.title} />
      <main className="max-w-3xl mx-auto pt-5 pb-12 sm:pt-10 lg:py-12 px-4">
      {isDraft && (
        <div className="mb-5 bg-yellow-100 border border-yellow-400 text-yellow-800 text-sm px-4 py-2 rounded-md flex items-center justify-between gap-4">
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
          className="inline-block bg-brand text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-sm hover:bg-brand-dark transition-colors"
        >
          {post.category.title}
        </Link>
      )}
      <h1 className="font-serif text-[24px] sm:text-3xl md:text-[42px] font-black leading-[1.2] md:leading-[1.1] tracking-tight text-ink mt-2.5 mb-3 sm:mb-4">
        {post.title}
      </h1>
      {showExcerpt && (
        <p className="text-[15px] sm:text-lg text-slate-600 leading-relaxed mb-4 sm:mb-6">
          {cleanedExcerpt}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 sm:pb-6 mb-5 sm:mb-8 border-b border-slate-200">
        <p className="text-xs sm:text-sm text-slate-500">
          {post.author ? (
            <>
              Oleh{' '}
              <Link
                href={`/penulis/${post.author.slug}`}
                className="font-semibold text-slate-800 hover:text-brand"
              >
                {post.author.name}
              </Link>{' '}
              ·{' '}
            </>
          ) : null}
          {formatDate(post.publishedAt)} · {readingTime} menit baca
        </p>
        {/* Di mobile tombol share sudah tersedia di FloatingShareBar bawah agar tidak duplikat */}
        <div className="hidden lg:block">
          <ShareButtons title={post.title} />
        </div>
      </div>

      {heroImage && (
        <figure className="-mx-4 sm:mx-0 mb-6 sm:mb-8">
          <div className="sm:rounded-xl overflow-hidden bg-slate-100 sm:ring-1 sm:ring-black/5">
            <Image
              src={heroImage}
              alt={post.mainImage?.alt || post.title}
              width={1600}
              height={900}
              sizes="(max-width: 768px) 100vw, 768px"
              className="w-full h-auto"
              priority
            />
          </div>
          {post.mainImage?.alt && post.mainImage.alt.trim() !== post.title.trim() && (
            <figcaption className="mt-2 px-4 sm:px-0 text-xs sm:text-[13px] text-slate-500 leading-relaxed">
              {post.mainImage.alt.trim()}
            </figcaption>
          )}
        </figure>
      )}

      {!isDraft && (
        <>
          <ArticleAudioPlayer
            title={post.title}
            text={bodyPlainStart}
            readingMinutes={readingTime}
          />
          <ArticleSummaryBox slug={slug} />
        </>
      )}

      <div
        className="prose prose-base sm:prose-lg max-w-none prose-p:leading-[1.78] prose-img:rounded-xl prose-headings:font-serif prose-headings:font-bold prose-a:text-brand"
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

      {!isDraft && <ArticleEngagement slug={slug} />}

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
