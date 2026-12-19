import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import Image from 'next/image'
import {getAuthorWithPosts} from '@/lib/db-queries'
import {imageUrl} from '@/lib/sanity'
import {SITE_NAME} from '@/lib/constants'
import ArticleCard from '@/components/ui/ArticleCard'
import Breadcrumb from '@/components/ui/Breadcrumb'

export const dynamic = 'force-dynamic'

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params
  const data = await getAuthorWithPosts(slug)
  if (!data.author) return {}
  return {
    title: data.author.name,
    description: data.author.bio || `Artikel oleh ${data.author.name} di ${SITE_NAME}`,
    alternates: {canonical: `/penulis/${slug}`},
  }
}

export default async function AuthorPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params
  const data = await getAuthorWithPosts(slug)

  if (!data.author) notFound()

  const avatar = imageUrl(data.author.image, 160, 160)

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <Breadcrumb items={[{label: data.author.name}]} />
      <div className="flex items-center gap-4 mb-8">
        {avatar && (
          <Image
            src={avatar}
            alt={data.author.name}
            width={64}
            height={64}
            className="rounded-full object-cover shrink-0"
          />
        )}
        <div>
          <h1 className="font-serif text-3xl md:text-4xl font-black tracking-tight">{data.author.name}</h1>
          {data.author.bio && <p className="text-gray-600 mt-1 max-w-2xl">{data.author.bio}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {data.posts.map((post) => (
          <ArticleCard key={post._id} article={post} size="medium" />
        ))}
      </div>

      {data.posts.length === 0 && <p className="text-gray-500 mt-6">Belum ada artikel dari penulis ini.</p>}
    </main>
  )
}
