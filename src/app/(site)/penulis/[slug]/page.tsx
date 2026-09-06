import {notFound} from 'next/navigation'
import Image from 'next/image'
import type {Metadata} from 'next'
import {client, imageUrl} from '@/lib/sanity'
import {AUTHOR_POSTS_QUERY} from '@/lib/queries'
import {SITE_NAME} from '@/lib/constants'
import ArticleCard from '@/components/ui/ArticleCard'
import Breadcrumb from '@/components/ui/Breadcrumb'
import type {ArticleCard as ArticleCardType} from '@/types'

type Data = {
  author: {name: string; bio?: string; image?: any} | null
  posts: ArticleCardType[]
}

export const revalidate = 60

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params
  const data: Data = await client.fetch(AUTHOR_POSTS_QUERY, {slug})
  if (!data.author) return {}
  return {
    title: data.author.name,
    description: `Artikel-artikel yang ditulis oleh ${data.author.name} di ${SITE_NAME}`,
    alternates: {canonical: `/penulis/${slug}`},
  }
}

export default async function AuthorPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params
  const data: Data = await client.fetch(AUTHOR_POSTS_QUERY, {slug})

  if (!data.author) notFound()

  const avatar = imageUrl(data.author.image, 80, 80)

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <Breadcrumb items={[{label: data.author.name}]} />

      <div className="flex items-center gap-4 mb-8 pb-6 border-b border-gray-200">
        {avatar && (
          <Image
            src={avatar}
            alt={data.author.name}
            width={80}
            height={80}
            className="rounded-full object-cover"
          />
        )}
        <div>
          <h1 className="font-serif text-2xl font-black">{data.author.name}</h1>
          {data.author.bio && <p className="text-sm text-gray-600 mt-1 max-w-xl">{data.author.bio}</p>}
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
