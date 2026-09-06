import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {client} from '@/lib/sanity'
import {CATEGORY_POSTS_QUERY} from '@/lib/queries'
import {SITE_NAME} from '@/lib/constants'
import ArticleCard from '@/components/ui/ArticleCard'
import Breadcrumb from '@/components/ui/Breadcrumb'
import type {ArticleCard as ArticleCardType} from '@/types'

type Data = {category: {title: string} | null; posts: ArticleCardType[]}

export const revalidate = 60

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params
  const data: Data = await client.fetch(CATEGORY_POSTS_QUERY, {slug})
  if (!data.category) return {}
  return {
    title: data.category.title,
    description: `Kumpulan berita kategori ${data.category.title} di ${SITE_NAME}`,
    alternates: {canonical: `/kategori/${slug}`},
  }
}

export default async function CategoryPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params
  const data: Data = await client.fetch(CATEGORY_POSTS_QUERY, {slug})

  if (!data.category) notFound()

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <Breadcrumb items={[{label: data.category.title}]} />
      <h1 className="font-serif text-3xl md:text-5xl font-black tracking-tight mb-8">{data.category.title}</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {data.posts.map((post) => (
          <ArticleCard key={post._id} article={post} size="medium" />
        ))}
      </div>

      {data.posts.length === 0 && <p className="text-gray-500 mt-6">Belum ada artikel di kategori ini.</p>}
    </main>
  )
}
