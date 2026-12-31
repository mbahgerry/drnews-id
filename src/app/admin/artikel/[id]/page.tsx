import {notFound, redirect} from 'next/navigation'
import {prisma} from '@/lib/prisma'
import {canAccessArticle, canPublish, getCurrentUser} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import ArticleEditor from '@/components/admin/ArticleEditor'

export const dynamic = 'force-dynamic'

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{id: string}>
}) {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')

  const isPublisher = canPublish(user)
  const {id} = await params
  const [article, categories, authors, tags] = await Promise.all([
    prisma.article.findUnique({
      where: {id},
      include: {tags: {select: {id: true}}},
    }),
    prisma.category.findMany({orderBy: [{sortOrder: 'asc'}, {title: 'asc'}], select: {id: true, title: true}}),
    prisma.author.findMany({orderBy: {name: 'asc'}, select: {id: true, name: true}}),
    prisma.tag.findMany({orderBy: {title: 'asc'}, select: {id: true, title: true}}),
  ])

  if (!article) notFound()
  if (
    !canAccessArticle(user, article) ||
    (!isPublisher && (article.status === 'PUBLISHED' || article.status === 'SCHEDULED'))
  ) {
    redirect('/admin')
  }

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink mb-4 sm:mb-6">
          Edit Berita
        </h1>
        <ArticleEditor
          initial={{
            id: article.id,
            title: article.title,
            slug: article.slug,
            excerpt: article.excerpt,
            contentHtml: article.contentHtml,
            mainImageUrl: article.mainImageUrl || '',
            mainImageAlt: article.mainImageAlt || '',
            status: article.status,
            revisionNote: article.revisionNote || '',
            isHeadline: article.isHeadline,
            isTrending: article.isTrending,
            aiInsight: article.aiInsight || '',
            videoEmbed: article.videoEmbed || '',
            twitterEmbed: article.twitterEmbed || '',
            metaTitle: article.metaTitle || '',
            metaDescription: article.metaDescription || '',
            noIndex: article.noIndex,
            categoryId: article.categoryId || '',
            authorId: article.authorId || '',
            publishedAt: article.publishedAt ? article.publishedAt.toISOString() : '',
            tagIds: article.tags.map((t) => t.id),
          }}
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
