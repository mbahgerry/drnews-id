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
    <section className="mb-12 bg-ink text-white rounded-lg p-8">
      <h2 className="font-serif text-2xl font-black mb-2">Jangan Ketinggalan Berita</h2>
      <p className="text-sm text-gray-300 mb-4">
        Daftarkan email Mbah untuk menerima ringkasan berita pilihan dari Dataradio.id.
      </p>

      {status === 'success' ? (
        <p className="text-sm text-green-400">
          Terima kasih — email Mbah sudah terdaftar.
        </p>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="flex gap-2 max-w-md">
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
              placeholder="Alamat email"
              disabled={status === 'loading'}
              className="flex-1 px-4 py-2 rounded-md text-black text-sm bg-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="bg-brand px-5 py-2 rounded-md text-sm font-semibold hover:bg-brand-dark disabled:opacity-60"
            >
              {status === 'loading' ? 'Mengirim...' : 'Subscribe'}
            </button>
          </form>
          {status === 'error' && (
            <p role="alert" className="text-sm text-red-400 mt-3">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  )
}
