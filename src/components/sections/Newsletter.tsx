'use client'

// Client Component karena ada form dengan state lokal.
// CATATAN: ini baru UI capture email di sisi frontend -- BELUM terhubung ke layanan
// pengiriman email sungguhan (misal Mailchimp/Resend/dst). Perlu API Route tambahan
// + integrasi provider email kalau fitur ini mau benar-benar aktif kirim newsletter.
import {useState, FormEvent} from 'react'

export default function Newsletter() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitted'>('idle')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    // TODO: kirim `email` ke API Route (misal /api/newsletter) yang terhubung
    // ke provider email pilihan Mbah, begitu fitur ini siap diaktifkan sungguhan.
    setStatus('submitted')
  }

  return (
    <section className="mb-12 pb-8 border-b border-gray-200 bg-ink text-white rounded-lg p-8">
      <h2 className="font-serif text-2xl font-black mb-2">Jangan Ketinggalan Berita</h2>
      <p className="text-sm text-gray-300 mb-4">Dapatkan ringkasan berita pilihan langsung ke email Mbah.</p>
      {status === 'submitted' ? (
        <p className="text-sm text-green-400">Terima kasih, email Mbah sudah tercatat.</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-2 max-w-md">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Alamat email"
            className="flex-1 px-4 py-2 rounded-md text-black text-sm"
          />
          <button type="submit" className="bg-brand px-5 py-2 rounded-md text-sm font-semibold hover:bg-brand-dark">
            Subscribe
          </button>
        </form>
      )}
    </section>
  )
}
