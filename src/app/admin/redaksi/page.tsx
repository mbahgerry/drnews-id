import {redirect} from 'next/navigation'
import {prisma} from '@/lib/prisma'
import {canManageTaxonomy, getCurrentUser, isAdmin} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import RedaksiManager from '@/components/admin/RedaksiManager'
import UserAccountsManager from '@/components/admin/UserAccountsManager'

export const dynamic = 'force-dynamic'

export default async function RedaksiAdminPage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')
  if (!canManageTaxonomy(user)) redirect('/admin')

  const adminUser = isAdmin(user)

  const [authors, subscribers, users] = await Promise.all([
    prisma.author.findMany({
      orderBy: {name: 'asc'},
      include: {_count: {select: {articles: true}}},
    }),
    adminUser
      ? prisma.subscriber.findMany({orderBy: {subscribedAt: 'desc'}})
      : Promise.resolve([]),
    adminUser
      ? prisma.user.findMany({
          orderBy: [{role: 'asc'}, {name: 'asc'}],
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            authorId: true,
            createdAt: true,
            author: {select: {id: true, name: true, slug: true}},
            _count: {select: {articles: true}},
          },
        })
      : Promise.resolve([]),
  ])

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8 space-y-8 sm:space-y-10">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink">
            {adminUser ? 'Tim Redaksi, Akun Login & Buletin' : 'Tim Penulis Redaksi'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {adminUser
              ? 'Kelola akun login Admin/Redaktur/Wartawan, profil byline penulis, dan pelanggan buletin Dataradio.id.'
              : 'Kelola profil byline wartawan/penulis Dataradio.id.'}
          </p>
        </div>

        {adminUser && (
          <UserAccountsManager
            users={users.map((u) => ({
              ...u,
              createdAt: u.createdAt.toISOString(),
            }))}
            authors={authors.map((a) => ({id: a.id, name: a.name, slug: a.slug}))}
            currentUserId={user.id}
          />
        )}

        <RedaksiManager
          authors={authors}
          showSubscribers={adminUser}
          subscribers={subscribers.map((s) => ({
            id: s.id,
            email: s.email,
            source: s.source,
            subscribedAt: s.subscribedAt.toISOString(),
          }))}
        />
      </main>
    </>
  )
}
