import {redirect} from 'next/navigation'
import {canPublish, getCurrentUser} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import CommentsModerator from '@/components/admin/CommentsModerator'

export const dynamic = 'force-dynamic'

export default async function AdminCommentsPage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')
  if (!canPublish(user)) redirect('/admin')

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="mb-5">
          <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink">
            Moderasi Komentar Pembaca
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Tinjau komentar yang masuk sebelum tampil di halaman berita publik sesuai Pedoman Media Siber.
          </p>
        </div>
        <CommentsModerator />
      </main>
    </>
  )
}
