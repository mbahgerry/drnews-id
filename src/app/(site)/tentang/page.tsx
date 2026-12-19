import type {Metadata} from 'next'
import Link from 'next/link'
import {SITE_NAME} from '@/lib/constants'
import Breadcrumb from '@/components/ui/Breadcrumb'

export const metadata: Metadata = {
  title: 'Tentang Kami & Redaksi',
  description: `Profil media, visi redaksi, dan susunan redaksi ${SITE_NAME} — portal berita lokal Kota Depok, nasional, dan internasional.`,
  alternates: {canonical: '/tentang'},
}

export default function TentangPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <Breadcrumb items={[{label: 'Tentang Kami & Redaksi'}]} />

      <h1 className="font-serif text-3xl md:text-5xl font-black tracking-tight text-ink mb-6">
        Tentang Kami &amp; Redaksi
      </h1>

      <div className="prose prose-lg max-w-none prose-headings:font-serif prose-headings:font-black prose-a:text-brand">
        <p>
          <strong>{SITE_NAME} (DR News)</strong> adalah portal berita digital yang menyajikan
          informasi aktual, terverifikasi, dan berimbang dengan fokus utama pada{' '}
          <strong>berita lokal Kota Depok</strong>, serta liputan{' '}
          <strong>nasional</strong> dan <strong>internasional</strong>.
        </p>

        <h2>Visi &amp; Komitmen Jurnalistik</h2>
        <p>
          Kami berkomitmen menghadirkan jurnalisme yang jernih, cepat, dan mudah dipahami oleh
          pembaca di semua perangkat. Setiap laporan melalui proses verifikasi dan mengacu pada
          Kode Etik Jurnalistik serta{' '}
          <Link href="/pedoman-media-siber">Pedoman Pemberitaan Media Siber</Link>.
        </p>

        <h2>Susunan Redaksi</h2>
        <p className="text-sm text-gray-500">
          <em>Catatan: sesuaikan nama badan hukum dan personel resmi di bawah ini sebelum peluncuran.</em>
        </p>
        <ul>
          <li><strong>Penerbit / Badan Hukum:</strong> [Nama Perusahaan / PT Media]</li>
          <li><strong>Penanggung Jawab / Pemimpin Redaksi:</strong> [Nama Pemimpin Redaksi]</li>
          <li><strong>Redaktur Pelaksana:</strong> [Nama Redaktur Pelaksana]</li>
          <li><strong>Tim Reporter &amp; Kontributor:</strong> Liputan Kota Depok, Nasional, dan Internasional</li>
          <li><strong>Teknologi &amp; Pengembangan Web:</strong> Tim IT {SITE_NAME}</li>
        </ul>

        <h2>Koreksi, Ralat &amp; Hak Jawab</h2>
        <p>
          Pembaca yang menemukan kekeliruan data, penulisan, atau ingin mengajukan hak jawab
          dapat menghubungi redaksi melalui halaman <Link href="/kontak">Kontak &amp; Hak Jawab</Link>.
        </p>
      </div>
    </main>
  )
}
