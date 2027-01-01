import type {Metadata} from 'next'
import Link from 'next/link'
import {SITE_NAME, SITE_URL} from '@/lib/constants'
import Breadcrumb from '@/components/ui/Breadcrumb'

export const metadata: Metadata = {
  title: 'Tentang Kami & Redaksi',
  description: `Profil media, visi jurnalistik, dan susunan redaksi ${SITE_NAME} (PT. Media Dapur Remaja) — portal berita lokal Kota Depok, nasional, dan internasional.`,
  alternates: {canonical: '/tentang'},
}

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'NewsMediaOrganization',
  name: SITE_NAME,
  alternateName: 'DR News',
  url: SITE_URL,
  logo: `${SITE_URL}/images/logo-drnews.png`,
  legalName: 'PT. Media Dapur Remaja',
  email: 'redaksi@dataradio.id',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Jl. Masjid Nurul Yaqin No. 216, Cinangka, Kec. Sawangan',
    addressLocality: 'Kota Depok',
    addressRegion: 'Jawa Barat',
    postalCode: '16516',
    addressCountry: 'ID',
  },
  publishingPrinciples: `${SITE_URL}/pedoman-media-siber`,
  correctionsPolicy: `${SITE_URL}/pedoman-media-siber`,
}

export default function TentangPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <Breadcrumb items={[{label: 'Tentang Kami & Redaksi'}]} />

      <div className="border-b-2 border-brand pb-4 mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-brand mb-1">
          Profil Media
        </p>
        <h1 className="font-serif text-3xl md:text-5xl font-black tracking-tight text-ink">
          Tentang Kami &amp; Redaksi
        </h1>
      </div>

      <div className="space-y-8 text-gray-700 leading-relaxed">
        <section className="space-y-4 text-base md:text-lg">
          <p>
            <strong className="text-ink">{SITE_NAME} (DR News)</strong> adalah portal berita digital
            yang diterbitkan oleh <strong className="text-ink">PT. Media Dapur Remaja</strong>.
            Kami menyajikan informasi aktual, terverifikasi, dan berimbang dengan fokus utama pada{' '}
            <strong className="text-ink">berita lokal Kota Depok</strong>, serta liputan{' '}
            <strong className="text-ink">nasional</strong> dan{' '}
            <strong className="text-ink">internasional</strong>.
          </p>
          <p>
            Kami berkomitmen menghadirkan jurnalisme yang jernih, cepat, dan mudah diakses di
            semua perangkat. Setiap laporan melalui proses verifikasi dan mengacu pada Kode Etik
            Jurnalistik serta{' '}
            <Link href="/pedoman-media-siber" className="text-brand font-semibold hover:underline">
              Pedoman Pemberitaan Media Siber
            </Link>
            .
          </p>
        </section>

        <section className="bg-gray-50 border border-gray-200 p-6 md:p-8">
          <h2 className="font-serif text-2xl font-black tracking-tight text-ink mb-5 pb-3 border-b border-gray-200">
            Susunan Redaksi
          </h2>
          <dl className="divide-y divide-gray-200 text-sm md:text-base">
            <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
              <dt className="font-bold text-gray-600">Penerbit / Badan Hukum</dt>
              <dd className="sm:col-span-2 font-semibold text-ink">PT. Media Dapur Remaja</dd>
            </div>
            <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
              <dt className="font-bold text-gray-600">Penanggung Jawab / Pemimpin Redaksi</dt>
              <dd className="sm:col-span-2 font-semibold text-ink">Ahmad Supiyadi</dd>
            </div>
            <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
              <dt className="font-bold text-gray-600">Tim Reporter &amp; Kontributor</dt>
              <dd className="sm:col-span-2 text-ink">
                Liputan Kota Depok, Nasional, dan Internasional
              </dd>
            </div>
            <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
              <dt className="font-bold text-gray-600">Alamat Redaksi</dt>
              <dd className="sm:col-span-2 text-ink">
                Jl. Masjid Nurul Yaqin No. 216, Cinangka, Kec. Sawangan, Kota Depok 16516
              </dd>
            </div>
            <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1">
              <dt className="font-bold text-gray-600">Email Redaksi</dt>
              <dd className="sm:col-span-2">
                <a
                  href="mailto:redaksi@dataradio.id"
                  className="text-brand font-semibold hover:underline"
                >
                  redaksi@dataradio.id
                </a>
              </dd>
            </div>
          </dl>
        </section>

        <section className="border-l-4 border-brand pl-5 py-1">
          <h2 className="font-serif text-xl font-black text-ink mb-2">
            Koreksi, Ralat &amp; Hak Jawab
          </h2>
          <p className="text-sm md:text-base text-gray-700">
            Pembaca yang menemukan kekeliruan data, penulisan, atau ingin mengajukan hak jawab
            dapat menghubungi redaksi melalui halaman{' '}
            <Link href="/kontak" className="text-brand font-semibold hover:underline">
              Kontak &amp; Hak Jawab
            </Link>
            .
          </p>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(organizationJsonLd)}}
      />
    </main>
  )
}
