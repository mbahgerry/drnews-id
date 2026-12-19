import {redirect} from 'next/navigation'
import {prisma} from '@/lib/prisma'
import {canPublish, getCurrentUser} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import ArticleEditor from '@/components/admin/ArticleEditor'

export const dynamic = 'force-dynamic'

export default async function NewArticlePage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')

  const isPublisher = canPublish(user)

  const [categories, authors, tags] = await Promise.all([
    prisma.category.findMany({orderBy: [{sortOrder: 'asc'}, {title: 'asc'}], select: {id: true, title: true}}),
    prisma.author.findMany({orderBy: {name: 'asc'}, select: {id: true, name: true}}),
    prisma.tag.findMany({orderBy: {title: 'asc'}, select: {id: true, title: true}}),
  ])

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink mb-4 sm:mb-6">
          Tulis Berita Baru
        </h1>
        <ArticleEditor
          initial={user.authorId ? {authorId: user.authorId} : undefined}
          categories={categories}
          authors={authors}
          initialTags={tags}
          canPublish={isPublisher}
          lockedAuthorId={!isPublisher ? user.authorId : null}
        />
      </main>
    </>
  )
}
