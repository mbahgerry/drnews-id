import Image from 'next/image'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import {getCurrentUser} from '@/lib/auth'
import LoginForm from '@/components/admin/LoginForm'

export const dynamic = 'force-dynamic'

export default async function AdminLoginPage() {
  const user = await getCurrentUser().catch(() => null)
  if (user) redirect('/admin')

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink px-4 py-12">
      <div className="w-full max-w-md bg-white p-8 shadow-xl">
        <div className="text-center mb-6">
          <Image
            src="/images/logo-drnews.png"
            alt="Dataradio.id"
            width={376}
            height={127}
            className="h-10 w-auto mx-auto mb-3"
          />
          <h1 className="font-serif text-2xl font-black tracking-tight text-ink">
            Panel Redaksi
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Dataradio.id — Self-Hosted Newsroom
          </p>
        </div>

        <LoginForm />

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs font-semibold text-gray-500 hover:text-brand">
            ← Kembali ke halaman utama
          </Link>
        </div>
      </div>
    </div>
  )
}
