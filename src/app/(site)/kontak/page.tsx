import type {Metadata} from 'next'
import Link from 'next/link'
import {SITE_NAME} from '@/lib/constants'
import Breadcrumb from '@/components/ui/Breadcrumb'

export const metadata: Metadata = {
  title: 'Kontak & Hak Jawab',
  description: `Informasi kontak redaksi, iklan, ralat berita, dan pengajuan hak jawab ${SITE_NAME} di Kota Depok.`,
  alternates: {canonical: '/kontak'},
}

export default function KontakPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <Breadcrumb items={[{label: 'Kontak & Hak Jawab'}]} />

      <h1 className="font-serif text-3xl md:text-5xl font-black tracking-tight text-ink mb-6">
        Kontak &amp; Hak Jawab
      </h1>

      <div className="prose prose-lg max-w-none prose-headings:font-serif prose-headings:font-black prose-a:text-brand">
        <p>
          Tim redaksi <strong>{SITE_NAME}</strong> menerima informasi berita, kerja sama,
          pengaduan pemberitaan, koreksi/ralat, serta permohonan hak jawab melalui saluran resmi
          berikut:
        </p>

        <h2>Alamat Redaksi</h2>
        <p>
          [Nama Gedung / Jalan, Kecamatan, Kota Depok, Jawa Barat]
        </p>

        <h2>Email Resmi</h2>
        <ul>
          <li><strong>Redaksi &amp; Kirim Berita:</strong> redaksi@dataradio.id</li>
          <li><strong>Koreksi &amp; Hak Jawab:</strong> redaksi@dataradio.id (subjek: <em>Hak Jawab / Ralat</em>)</li>
          <li><strong>Iklan &amp; Kerja Sama:</strong> bisnis@dataradio.id</li>
        </ul>

        <h2>Jam Layanan Redaksi</h2>
        <p>Senin – Jumat, 09.00 – 17.00 WIB (liputan berita aktual tetap berjalan setiap hari).</p>

        <h2>Pengajuan Hak Jawab / Ralat</h2>
        <p>
          Mohon sertakan tautan berita yang dimaksud, bagian yang perlu dikoreksi, serta bukti
          atau penjelasan pendukung agar redaksi dapat menindaklanjuti sesuai{' '}
          <Link href="/pedoman-media-siber">Pedoman Media Siber</Link>.
        </p>
      </div>
    </main>
  )
}
