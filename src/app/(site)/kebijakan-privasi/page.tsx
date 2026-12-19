import type {Metadata} from 'next'
import Link from 'next/link'
import {SITE_NAME} from '@/lib/constants'
import Breadcrumb from '@/components/ui/Breadcrumb'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description: `Kebijakan privasi dan pengelolaan data pembaca pada portal berita ${SITE_NAME}.`,
  alternates: {canonical: '/kebijakan-privasi'},
}

export default function KebijakanPrivasiPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <Breadcrumb items={[{label: 'Kebijakan Privasi'}]} />

      <h1 className="font-serif text-3xl md:text-5xl font-black tracking-tight text-ink mb-6">
        Kebijakan Privasi
      </h1>

      <div className="prose prose-lg max-w-none prose-headings:font-serif prose-headings:font-black prose-a:text-brand">
        <p>
          <strong>{SITE_NAME}</strong> menghargai privasi setiap pembaca. Dokumen ini
          menjelaskan secara singkat data apa saja yang dikumpulkan dan bagaimana kami
          menggunakannya.
        </p>

        <h2>1. Data Newsletter</h2>
        <p>
          Jika Anda mendaftar pada layanan newsletter, kami hanya menyimpan alamat email Anda
          untuk keperluan pengiriman ringkasan berita {SITE_NAME}. Kami tidak menjual atau
          membagikan alamat email tersebut kepada pihak ketiga tanpa persetujuan Anda.
        </p>

        <h2>2. Cookie &amp; Sesi</h2>
        <p>
          Situs ini menggunakan cookie teknis seperlunya untuk menjaga fungsi dasar aplikasi
          dan keamanan sesi redaksi.
        </p>

        <h2>3. Tautan Eksternal</h2>
        <p>
          Artikel kami dapat memuat tautan atau embed ke situs pihak ketiga (seperti YouTube
          atau X/Twitter) yang memiliki kebijakan privasi tersendiri di luar kendali {SITE_NAME}.
        </p>

        <h2>4. Pertanyaan &amp; Penghapusan Data</h2>
        <p>
          Untuk permintaan informasi atau penghapusan alamat email dari daftar newsletter,
          silakan hubungi kami melalui halaman <Link href="/kontak">Kontak</Link>.
        </p>
      </div>
    </main>
  )
}
