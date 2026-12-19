import Link from 'next/link'
import {redirect} from 'next/navigation'
import {ArticleStatus} from '@prisma/client'
import {prisma} from '@/lib/prisma'
import {getCurrentUser} from '@/lib/auth'
import {formatDateShort} from '@/lib/utils'
import AdminNav from '@/components/admin/AdminNav'
import ArticleTableActions from '@/components/admin/ArticleTableActions'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')

  const [articles, publishedCount, draftCount, categoryCount, subscriberCount] = await Promise.all([
    prisma.article.findMany({
      orderBy: {updatedAt: 'desc'},
      include: {
        category: {select: {title: true}},
        author: {select: {name: true}},
      },
    }),
    prisma.article.count({where: {status: ArticleStatus.PUBLISHED}}),
    prisma.article.count({where: {status: ArticleStatus.DRAFT}}),
    prisma.category.count(),
    prisma.subscriber.count(),
  ])

  const stats = [
    {label: 'Total Artikel', value: articles.length},
    {label: 'Tayang', value: publishedCount},
    {label: 'Draft', value: draftCount},
    {label: 'Kategori', value: categoryCount},
    {label: 'Newsletter', value: subscriberCount},
  ]

  return (
    <>
      <AdminNav userName={user.name} />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-serif text-3xl font-black tracking-tight text-ink">
              Daftar Berita
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Kelola berita lokal Kota Depok, nasional, dan internasional langsung dari server sendiri.
            </p>
          </div>
          <Link
            href="/admin/artikel/baru"
            className="bg-brand hover:bg-brand-dark text-white text-sm font-bold px-5 py-2.5 transition-colors"
          >
            + Tulis Berita Baru
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-white border border-gray-200 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{s.label}</p>
              <p className="font-serif text-2xl font-black text-ink mt-1">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs font-bold uppercase tracking-wide text-gray-600">
              <tr>
                <th className="px-4 py-3">Judul</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Update</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {articles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    Belum ada berita. Klik <strong>+ Tulis Berita Baru</strong> untuk mulai.
                  </td>
                </tr>
              ) : (
                articles.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 max-w-md">
                      <Link
                        href={`/admin/artikel/${a.id}`}
                        className="font-semibold text-ink hover:text-brand line-clamp-2"
                      >
                        {a.title}
                      </Link>
                      <div className="flex gap-2 mt-1">
                        {a.isHeadline && (
                          <span className="text-[10px] font-bold uppercase bg-brand/10 text-brand px-1.5 py-0.5">
                            Headline
                          </span>
                        )}
                        {a.isTrending && (
                          <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5">
                            Trending
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {a.category?.title || '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          a.status === 'PUBLISHED'
                            ? 'text-[11px] font-bold uppercase px-2 py-0.5 bg-green-100 text-green-800'
                            : 'text-[11px] font-bold uppercase px-2 py-0.5 bg-gray-200 text-gray-700'
                        }
                      >
                        {a.status === 'PUBLISHED' ? 'Tayang' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {formatDateShort(a.updatedAt.toISOString())}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ArticleTableActions id={a.id} slug={a.slug} status={a.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </>
  )
}
