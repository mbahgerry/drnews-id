import {redirect} from 'next/navigation'
import {prisma} from '@/lib/prisma'
import {canManageTaxonomy, getCurrentUser} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import TaxonomyManager from '@/components/admin/TaxonomyManager'

export const dynamic = 'force-dynamic'

export default async function TaxonomyAdminPage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')
  if (!canManageTaxonomy(user)) redirect('/admin')

  const [categories, tags, breakingItems, articles] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{sortOrder: 'asc'}, {title: 'asc'}],
      include: {_count: {select: {articles: true}}},
    }),
    prisma.tag.findMany({
      orderBy: {title: 'asc'},
      include: {_count: {select: {articles: true}}},
    }),
    prisma.breakingNewsItem.findMany({
      orderBy: [{sortOrder: 'asc'}, {createdAt: 'desc'}],
      include: {article: {select: {title: true, slug: true}}},
    }),
    prisma.article.findMany({
      orderBy: {updatedAt: 'desc'},
      take: 30,
      select: {id: true, title: true},
    }),
  ])

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink mb-5 sm:mb-6">
          Kategori, Tag &amp; Breaking News
        </h1>
        <TaxonomyManager
          categories={categories}
          tags={tags}
          breakingItems={breakingItems}
          articles={articles}
        />
      </main>
    </>
  )
}
