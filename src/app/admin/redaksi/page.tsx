import {redirect} from 'next/navigation'
import {prisma} from '@/lib/prisma'
import {getCurrentUser} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import RedaksiManager from '@/components/admin/RedaksiManager'

export const dynamic = 'force-dynamic'

export default async function RedaksiAdminPage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')

  const [authors, subscribers] = await Promise.all([
    prisma.author.findMany({
      orderBy: {name: 'asc'},
      include: {_count: {select: {articles: true}}},
    }),
    prisma.subscriber.findMany({
      orderBy: {subscribedAt: 'desc'},
    }),
  ])

  return (
    <>
      <AdminNav userName={user.name} />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink">
            Penulis &amp; Buletin Redaksi
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kelola profil wartawan/penulis serta daftar pelanggan buletin Dataradio.id.
          </p>
        </div>

        <RedaksiManager
          authors={authors}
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
