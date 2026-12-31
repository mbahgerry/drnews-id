import Link from 'next/link'
import {redirect} from 'next/navigation'
import {ArticleStatus, Prisma} from '@prisma/client'
import {prisma} from '@/lib/prisma'
import {canPublish, getCurrentUser} from '@/lib/auth'
import {formatDateShort} from '@/lib/utils'
import AdminNav from '@/components/admin/AdminNav'
import ArticleTableActions from '@/components/admin/ArticleTableActions'

export const dynamic = 'force-dynamic'

const PAGE_SIZE = 20

function buildAdminQuery(params: {
  q?: string
  status?: string
  category?: string
  page?: number
}) {
  const sp = new URLSearchParams()
  if (params.q) sp.set('q', params.q)
  if (params.status && params.status !== 'ALL') sp.set('status', params.status)
  if (params.category) sp.set('category', params.category)
  if (params.page && params.page > 1) sp.set('page', String(params.page))
  const qs = sp.toString()
  return qs ? `/admin?${qs}` : '/admin'
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{q?: string; status?: string; category?: string; page?: string}>
}) {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')

  const sp = await searchParams
  const q = (sp.q || '').trim()
  const validStatuses = ['PUBLISHED', 'SCHEDULED', 'IN_REVIEW', 'DRAFT']
  const statusFilter = sp.status && validStatuses.includes(sp.status) ? sp.status : 'ALL'
  const categoryFilter = (sp.category || '').trim()
  const currentPage = Math.max(1, Number.parseInt(sp.page || '1', 10) || 1)

  const isPublisher = canPublish(user)
  const ownerScope: Prisma.ArticleWhereInput = isPublisher
    ? {}
    : {
        OR: [
          {createdById: user.id},
          ...(user.authorId ? [{authorId: user.authorId}] : []),
        ],
      }

  const filterClauses: Prisma.ArticleWhereInput[] = []
  if (!isPublisher) filterClauses.push(ownerScope)
  if (q) {
    filterClauses.push({
      OR: [
        {title: {contains: q, mode: 'insensitive'}},
        {excerpt: {contains: q, mode: 'insensitive'}},
        {slug: {contains: q, mode: 'insensitive'}},
      ],
    })
  }
  if (statusFilter !== 'ALL') {
    filterClauses.push({status: statusFilter as ArticleStatus})
  }
  if (categoryFilter) {
    filterClauses.push({categoryId: categoryFilter})
  }
  const where: Prisma.ArticleWhereInput = filterClauses.length > 0 ? {AND: filterClauses} : {}

  const [
    articles,
    filteredTotal,
    totalCount,
    publishedCount,
    scheduledCount,
    inReviewCount,
    draftCount,
    categoryCount,
    subscriberCount,
    categories,
  ] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: [{publishedAt: 'desc'}, {updatedAt: 'desc'}],
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        category: {select: {title: true}},
        author: {select: {name: true}},
      },
    }),
    prisma.article.count({where}),
    prisma.article.count({where: ownerScope}),
    prisma.article.count({where: {AND: [ownerScope, {status: ArticleStatus.PUBLISHED}]}}),
    prisma.article.count({where: {AND: [ownerScope, {status: ArticleStatus.SCHEDULED}]}}),
    prisma.article.count({where: {AND: [ownerScope, {status: ArticleStatus.IN_REVIEW}]}}),
    prisma.article.count({where: {AND: [ownerScope, {status: ArticleStatus.DRAFT}]}}),
    prisma.category.count(),
    prisma.subscriber.count(),
    prisma.category.findMany({
      orderBy: [{sortOrder: 'asc'}, {title: 'asc'}],
      select: {id: true, title: true, _count: {select: {articles: true}}},
    }),
  ])

  const totalPages = Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE))
  const hasFilters = Boolean(q || statusFilter !== 'ALL' || categoryFilter)

  const stats = isPublisher
    ? [
        {label: 'Total Artikel', value: totalCount, accent: 'text-ink'},
        {label: 'Tayang', value: publishedCount, accent: 'text-emerald-700'},
        {label: 'Terjadwal', value: scheduledCount, accent: 'text-sky-700'},
        {label: 'Review Redaktur', value: inReviewCount, accent: 'text-amber-700'},
        {label: 'Draft', value: draftCount, accent: 'text-slate-600'},
      ]
    : [
        {label: 'Berita Saya', value: totalCount, accent: 'text-ink'},
        {label: 'Sudah Tayang', value: publishedCount, accent: 'text-emerald-700'},
        {label: 'Menunggu Review', value: inReviewCount, accent: 'text-amber-700'},
        {label: 'Draft', value: draftCount, accent: 'text-slate-600'},
      ]

  // Simpan referensi count agar tidak warning unused jika ditampilkan di filter dropdown
  void categoryCount
  void subscriberCount

  const statusBadge = (status: ArticleStatus) => {
    if (status === 'PUBLISHED') {
      return {label: 'Tayang', cls: 'bg-emerald-100 text-emerald-800'}
    }
    if (status === 'SCHEDULED') {
      return {label: 'Terjadwal', cls: 'bg-sky-100 text-sky-800'}
    }
    if (status === 'IN_REVIEW') {
      return {label: 'Review', cls: 'bg-amber-100 text-amber-800'}
    }
    return {label: 'Draft', cls: 'bg-slate-200 text-slate-700'}
  }

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink">
              {isPublisher ? 'Daftar Berita' : 'Berita Saya'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {isPublisher
                ? 'Kelola naskah, review draft wartawan, status tayang, headline, dan rubrik Dataradio.id.'
                : 'Tulis dan edit naskah berita Anda. Simpan sebagai Draft agar dapat ditinjau & diterbitkan oleh Redaktur/Admin.'}
            </p>
          </div>
          <Link
            href="/admin/artikel/baru"
            className="hidden sm:inline-flex items-center bg-brand hover:bg-brand-dark text-white text-sm font-bold px-5 py-2.5 rounded-lg shadow-xs transition-colors"
          >
            + Tulis Berita Baru
          </Link>
        </div>

        {/* Ringkasan Statistik — rapi tanpa kartu yatim di mobile */}
        <div className={`grid gap-2.5 sm:gap-3.5 mb-5 sm:mb-6 ${isPublisher ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-3'}`}>
          {stats.map((s, idx) => (
            <div
              key={s.label}
              className={`bg-white border border-slate-200/90 rounded-xl p-3.5 sm:p-4 shadow-2xs ${
                isPublisher && idx === stats.length - 1 ? 'col-span-2 sm:col-span-1' : ''
              }`}
            >
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {s.label}
              </p>
              <p className={`font-serif text-xl sm:text-2xl font-black mt-0.5 sm:mt-1 tabular-nums ${s.accent}`}>
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Bar Pencarian & Filter */}
        <form
          method="GET"
          action="/admin"
          className="bg-white border border-slate-200/90 rounded-xl p-3.5 sm:p-4 mb-5 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 shadow-2xs"
        >
          <div className="col-span-2 sm:flex-1 sm:min-w-[200px]">
            <label htmlFor="admin-search" className="sr-only">
              Cari judul berita
            </label>
            <input
              id="admin-search"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Cari judul atau ringkasan berita..."
              className="w-full min-h-11 sm:min-h-0 rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>

          <select
            name="status"
            defaultValue={statusFilter}
            aria-label="Filter status"
            className="min-h-11 sm:min-h-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:border-brand"
          >
            <option value="ALL">Semua Status</option>
            <option value="PUBLISHED">Tayang ({publishedCount})</option>
            <option value="SCHEDULED">Terjadwal ({scheduledCount})</option>
            <option value="IN_REVIEW">Review ({inReviewCount})</option>
            <option value="DRAFT">Draft ({draftCount})</option>
          </select>

          <select
            name="category"
            defaultValue={categoryFilter}
            aria-label="Filter kategori"
            className="min-h-11 sm:min-h-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 sm:max-w-[210px] focus:outline-none focus:border-brand"
          >
            <option value="">Semua Kategori</option>
            {categories
              .filter((c) => c._count.articles > 0 || c.id === categoryFilter)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c._count.articles})
                </option>
              ))}
          </select>

          <button
            type="submit"
            className="col-span-2 sm:col-span-1 min-h-11 sm:min-h-0 bg-ink hover:bg-slate-800 text-white text-sm font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
          >
            Terapkan Filter
          </button>

          {hasFilters && (
            <Link
              href="/admin"
              className="col-span-2 sm:col-span-1 text-center text-xs font-semibold text-slate-500 hover:text-brand py-2"
            >
              Reset Filter
            </Link>
          )}
        </form>

        {/* Daftar Kartu Mobile (< md) — 0 scroll horizontal, tombol aksi besar */}
        <div className="md:hidden space-y-3 mb-4">
          {articles.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-xl p-8 text-center text-sm text-slate-500">
              {hasFilters ? (
                <>
                  Tidak ada berita yang cocok.{' '}
                  <Link href="/admin" className="text-brand font-semibold underline">
                    Tampilkan semua
                  </Link>
                </>
              ) : (
                <>
                  Belum ada berita. Tap <strong>+ Tulis</strong> di pojok kanan atas untuk mulai.
                </>
              )}
            </div>
          ) : (
            articles.map((a) => (
              <article
                key={a.id}
                className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs"
              >
                <div className="flex items-start gap-3">
                  <div className="w-20 h-14 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200/80">
                    {a.mainImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.mainImageUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-400">
                        NO IMG
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {(() => {
                        const badge = statusBadge(a.status)
                        return (
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        )
                      })()}
                      {a.category && (
                        <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                          {a.category.title}
                        </span>
                      )}
                      {a.isHeadline && (
                        <span className="text-[10px] font-bold uppercase bg-brand/10 text-brand px-1.5 py-0.5 rounded-sm">
                          Headline
                        </span>
                      )}
                      {a.revisionNote && a.status !== 'PUBLISHED' && (
                        <span className="text-[10px] font-bold uppercase bg-red-100 text-red-700 px-1.5 py-0.5 rounded-sm">
                          Ada Revisi
                        </span>
                      )}
                    </div>
                    <h2 className="font-semibold text-sm text-ink leading-snug line-clamp-2">
                      {a.title}
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {a.author?.name || 'Redaksi'} ·{' '}
                      {formatDateShort((a.publishedAt ?? a.updatedAt).toISOString())} ·{' '}
                      {a.viewCount.toLocaleString('id-ID')} views
                    </p>
                  </div>
                </div>

                <ArticleTableActions
                  id={a.id}
                  slug={a.slug}
                  status={a.status}
                  canPublish={isPublisher}
                  layout="mobile-card"
                />
              </article>
            ))
          )}
        </div>

        {/* Tabel Artikel Desktop (md+) + Footer Paginasi Bersama */}
        <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Berita</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {articles.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                      {hasFilters ? (
                        <>
                          Tidak ada berita yang cocok dengan filter saat ini.{' '}
                          <Link href="/admin" className="text-brand font-semibold hover:underline">
                            Tampilkan semua berita
                          </Link>
                        </>
                      ) : (
                        <>
                          Belum ada berita. Klik <strong>+ Tulis Berita Baru</strong> untuk mulai.
                        </>
                      )}
                    </td>
                  </tr>
                ) : (
                  articles.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3.5 max-w-md">
                        <div className="flex items-start gap-3">
                          <div className="w-16 h-11 rounded-md bg-slate-100 overflow-hidden shrink-0 border border-slate-200/80">
                            {a.mainImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={a.mainImageUrl}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-400">
                                NO IMG
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/artikel/${a.id}`}
                              className="font-semibold text-ink hover:text-brand line-clamp-2 leading-snug"
                            >
                              {a.title}
                            </Link>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              {a.author?.name && (
                                <span className="text-xs text-slate-500">{a.author.name}</span>
                              )}
                              {a.isHeadline && (
                                <span className="text-[10px] font-bold uppercase bg-brand/10 text-brand px-1.5 py-0.5 rounded-sm">
                                  Headline
                                </span>
                              )}
                              {a.isTrending && (
                                <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-sm">
                                  Trending
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {a.category ? (
                          <span className="inline-block text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                            {a.category.title}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {(() => {
                          const badge = statusBadge(a.status)
                          return (
                            <span
                              className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          )
                        })()}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 tabular-nums whitespace-nowrap">
                        {a.viewCount.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 text-xs whitespace-nowrap">
                        {formatDateShort((a.publishedAt ?? a.updatedAt).toISOString())}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <ArticleTableActions
                          id={a.id}
                          slug={a.slug}
                          status={a.status}
                          canPublish={isPublisher}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer Paginasi */}
          {filteredTotal > 0 && (
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <p>
                Menampilkan{' '}
                <strong>
                  {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredTotal)}
                </strong>{' '}
                dari <strong>{filteredTotal}</strong> berita
              </p>

              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  {currentPage > 1 ? (
                    <Link
                      href={buildAdminQuery({
                        q,
                        status: statusFilter,
                        category: categoryFilter,
                        page: currentPage - 1,
                      })}
                      className="px-3 py-1.5 rounded-md border border-slate-300 bg-white font-semibold hover:border-brand hover:text-brand"
                    >
                      ← Sebelumnya
                    </Link>
                  ) : (
                    <span className="px-3 py-1.5 rounded-md border border-slate-200 text-slate-400">
                      ← Sebelumnya
                    </span>
                  )}
                  <span className="px-2 font-semibold">
                    Hal. {currentPage} / {totalPages}
                  </span>
                  {currentPage < totalPages ? (
                    <Link
                      href={buildAdminQuery({
                        q,
                        status: statusFilter,
                        category: categoryFilter,
                        page: currentPage + 1,
                      })}
                      className="px-3 py-1.5 rounded-md border border-slate-300 bg-white font-semibold hover:border-brand hover:text-brand"
                    >
                      Berikutnya →
                    </Link>
                  ) : (
                    <span className="px-3 py-1.5 rounded-md border border-slate-200 text-slate-400">
                      Berikutnya →
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  )
}
