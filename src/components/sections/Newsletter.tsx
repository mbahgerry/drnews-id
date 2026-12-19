'use client'

// Client Component karena ada form dengan state lokal.
//
// Form ini SUNGGUHAN menyimpan email ke Sanity lewat /api/newsletter (muncul di Studio
// sebagai "Pelanggan Newsletter"). Versi sebelumnya cuma menampilkan pesan "email Mbah
// sudah tercatat" tanpa mengirim data ke mana pun -- pesan yang tidak benar, dan semua
// email yang pernah diisi pengunjung hilang begitu saja.
//
// Yang BELUM ada: pengiriman email massal ke daftar pelanggan tersebut. Untuk itu
// daftarnya tinggal diekspor dari Studio ke penyedia email (Mailchimp/Resend/dsb).
import {useState, FormEvent} from 'react'

type Status = 'idle' | 'loading' | 'success' | 'error'

export default function Newsletter() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setError('')
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({email}),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Pendaftaran gagal, coba lagi')
      setStatus('success')
      setEmail('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pendaftaran gagal, coba lagi')
      setStatus('error')
    }
  }

  return (
    <section className="mb-6 rounded-2xl bg-gradient-to-r from-[#eff6fd] via-slate-50 to-[#eff6fd] border border-brand/15 p-7 sm:p-9">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-brand mb-1.5">
            Buletin Redaksi
          </p>
          <h2 className="font-serif text-2xl sm:text-[26px] font-black tracking-tight text-ink mb-2">
            Ringkasan Berita Pilihan di Kotak Masuk Anda
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
            Daftarkan alamat email Anda untuk menerima rangkuman berita terbaru Kota Depok,
            kebijakan daerah, dan kabar nasional pilihan redaksi Dataradio.id.
          </p>
        </div>

        <div className="lg:col-span-5">
          {status === 'success' ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800">
              Terima kasih — alamat email Anda sudah terdaftar di buletin Dataradio.id.
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="newsletter-email" className="sr-only">
                  Alamat email
                </label>
                <input
                  id="newsletter-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  disabled={status === 'loading'}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="bg-brand text-white px-5 py-2.5 rounded-lg text-sm font-bold hover:bg-brand-dark transition-colors disabled:opacity-60 shrink-0 cursor-pointer"
                >
                  {status === 'loading' ? 'Mengirim...' : 'Langganan'}
                </button>
              </form>
              {status === 'error' && (
                <p role="alert" className="text-xs font-medium text-red-600 mt-2.5">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}
