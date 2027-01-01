import type {Metadata} from 'next'
import Link from 'next/link'
import {SITE_NAME} from '@/lib/constants'
import Breadcrumb from '@/components/ui/Breadcrumb'

export const metadata: Metadata = {
  title: 'Kontak & Hak Jawab',
  description: `Informasi kontak resmi, alamat redaksi di Kota Depok, kerja sama, ralat berita, dan pengajuan hak jawab ${SITE_NAME} (PT. Media Dapur Remaja).`,
  alternates: {canonical: '/kontak'},
}

export default function KontakPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <Breadcrumb items={[{label: 'Kontak & Hak Jawab'}]} />

      <div className="border-b-2 border-brand pb-4 mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand mb-1">
          Hubungi Kami
        </p>
        <h1 className="font-serif text-3xl md:text-5xl font-black tracking-tight text-ink">
          Kontak &amp; Hak Jawab
        </h1>
      </div>

      <p className="text-base md:text-lg text-gray-700 leading-relaxed mb-8">
        Tim redaksi <strong className="text-ink">{SITE_NAME}</strong> (PT. Media Dapur Remaja)
        menerima informasi berita, kerja sama, pengaduan pemberitaan, koreksi/ralat, serta
        permohonan hak jawab melalui saluran resmi berikut:
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <section className="bg-gray-50 border border-gray-200 p-6">
          <h2 className="font-serif text-lg font-black text-ink mb-2">Alamat Redaksi</h2>
          <p className="text-sm font-semibold text-gray-800">PT. Media Dapur Remaja</p>
          <p className="text-sm text-gray-600 mt-1 leading-relaxed">
            Jl. Masjid Nurul Yaqin No. 216
            <br />
            Cinangka, Kec. Sawangan
            <br />
            Kota Depok, Jawa Barat 16516
          </p>
        </section>

        <section className="bg-gray-50 border border-gray-200 p-6">
          <h2 className="font-serif text-lg font-black text-ink mb-2">Email Resmi</h2>
          <ul className="space-y-2.5 text-sm text-gray-700">
            <li>
              <span className="block text-xs font-bold uppercase tracking-wide text-gray-500">
                Redaksi &amp; Kirim Berita
              </span>
              <a
                href="mailto:redaksi@dataradio.id"
                className="text-brand font-semibold hover:underline"
              >
                redaksi@dataradio.id
              </a>
            </li>
            <li>
              <span className="block text-xs font-bold uppercase tracking-wide text-gray-500">
                Koreksi &amp; Hak Jawab
              </span>
              <a
                href="mailto:redaksi@dataradio.id?subject=Hak%20Jawab%20%2F%20Ralat%20Berita"
                className="text-brand font-semibold hover:underline"
              >
                redaksi@dataradio.id
              </a>{' '}
              <span className="text-xs text-gray-500">(subjek: Hak Jawab / Ralat)</span>
            </li>
            <li>
              <span className="block text-xs font-bold uppercase tracking-wide text-gray-500">
                Iklan &amp; Kerja Sama
              </span>
              <a
                href="mailto:redaksi@dataradio.id?subject=Iklan%20%26%20Kerja%20Sama%20Dataradio.id"
                className="text-brand font-semibold hover:underline"
              >
                redaksi@dataradio.id
              </a>
            </li>
          </ul>
        </section>
      </div>

      <section className="space-y-6">
        <div className="bg-white border border-gray-200 p-6">
          <h2 className="font-serif text-xl font-black text-ink mb-2">Jam Layanan Redaksi</h2>
          <p className="text-sm md:text-base text-gray-700">
            Senin – Jumat, 09.00 – 17.00 WIB (liputan berita aktual tetap berjalan setiap hari).
          </p>
        </div>

        <div className="border-l-4 border-brand pl-5 py-1">
          <h2 className="font-serif text-xl font-black text-ink mb-2">
            Prosedur Pengajuan Hak Jawab / Ralat
          </h2>
          <p className="text-sm md:text-base text-gray-700 leading-relaxed">
            Mohon sertakan tautan berita yang dimaksud, bagian yang perlu dikoreksi, serta bukti
            atau penjelasan pendukung agar redaksi dapat menindaklanjuti sesuai{' '}
            <Link href="/pedoman-media-siber" className="text-brand font-semibold hover:underline">
              Pedoman Media Siber
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  )
}
