import {redirect} from 'next/navigation'
import {canPublish, getCurrentUser} from '@/lib/auth'
import AdminNav from '@/components/admin/AdminNav'
import MediaLibraryManager from '@/components/admin/MediaLibraryManager'

export const dynamic = 'force-dynamic'

export default async function AdminMediaPage() {
  const user = await getCurrentUser().catch(() => null)
  if (!user) redirect('/admin/login')

  return (
    <>
      <AdminNav userName={user.name} userRole={user.role} />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="mb-5">
          <h1 className="font-serif text-2xl sm:text-3xl font-black tracking-tight text-ink">
            Media Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Kelola foto unggahan, atur teks alt SEO &amp; keterangan gambar, dan salin URL untuk digunakan di berita.
          </p>
        </div>
        <MediaLibraryManager canManageAll={canPublish(user)} currentUserId={user.id} />
      </main>
    </>
  )
}
