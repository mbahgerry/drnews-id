import {redirect} from 'next/navigation'
import {prisma} from '@/lib/prisma'
import {getCurrentUser, roleLabel} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import PasswordChangeForm from '@/components/admin/PasswordChangeForm'

export const dynamic = 'force-dynamic'

export default async function AccountSettingsPage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')

  const author = user.authorId
    ? await prisma.author.findUnique({
        where: {id: user.authorId},
        select: {name: true, slug: true},
      })
    : null

  const roleSummary =
    user.role === 'ADMIN'
      ? 'Akses penuh: kelola semua berita, kategori, breaking news, akun login redaksi, penulis, dan buletin.'
      : user.role === 'EDITOR'
        ? 'Redaktur: bisa meninjau draft wartawan, menerbitkan & mengedit semua berita, serta mengatur kategori/breaking news.'
        : 'Wartawan: bisa menulis & mengedit naskah berita sendiri sebagai Draft untuk ditinjau dan diterbitkan oleh Redaktur/Admin.'

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink">
            Akun Saya
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Informasi peran akun redaksi dan pengaturan keamanan password Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <section className="md:col-span-5 bg-white border border-slate-200/90 rounded-xl p-6 space-y-3 shadow-2xs">
            <h2 className="font-serif text-lg font-black text-ink">Profil Login</h2>
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Nama</dt>
                <dd className="font-semibold text-ink">{user.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Email</dt>
                <dd className="font-mono text-xs text-slate-700">{user.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Peran</dt>
                <dd className="font-bold text-brand">{roleLabel(user.role)}</dd>
              </div>
              {author && (
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Byline Penulis
                  </dt>
                  <dd className="text-slate-700">
                    {author.name} <span className="text-xs text-slate-400">(/penulis/{author.slug})</span>
                  </dd>
                </div>
              )}
            </dl>
            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
              {roleSummary}
            </p>
          </section>

          <section className="md:col-span-7 bg-white border border-slate-200/90 rounded-xl p-6 shadow-2xs">
            <h2 className="font-serif text-lg font-black text-ink mb-4">Ganti Password</h2>
            <PasswordChangeForm />
          </section>
        </div>
      </main>
    </>
  )
}
