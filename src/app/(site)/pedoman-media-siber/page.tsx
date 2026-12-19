import type {Metadata} from 'next'
import Link from 'next/link'
import {SITE_NAME} from '@/lib/constants'
import Breadcrumb from '@/components/ui/Breadcrumb'

export const metadata: Metadata = {
  title: 'Pedoman Media Siber',
  description: `Pedoman Pemberitaan Media Siber ${SITE_NAME} mengacu pada standar Dewan Pers Republik Indonesia.`,
  alternates: {canonical: '/pedoman-media-siber'},
}

export default function PedomanMediaSiberPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <Breadcrumb items={[{label: 'Pedoman Media Siber'}]} />

      <h1 className="font-serif text-3xl md:text-5xl font-black tracking-tight text-ink mb-6">
        Pedoman Media Siber
      </h1>

      <div className="prose prose-lg max-w-none prose-headings:font-serif prose-headings:font-black prose-a:text-brand">
        <p>
          <strong>{SITE_NAME}</strong> berpedoman pada Undang-Undang Nomor 40 Tahun 1999 tentang
          Pers, Kode Etik Jurnalistik, serta Pedoman Pemberitaan Media Siber yang ditetapkan oleh
          Dewan Pers.
        </p>

        <h2>1. Verifikasi dan Keberimbangan Berita</h2>
        <p>
          Pada prinsipnya setiap berita wajib melalui proses verifikasi sebelum dipublikasikan.
          Berita yang berpotensi merugikan pihak lain wajib memenuhi prinsip akurasi dan
          keberimbangan. Apabila terdapat kondisi mendesak yang belum memungkinkan verifikasi
          penuh, redaksi wajib mencantumkan keterangan bahwa berita tersebut masih memerlukan
          verifikasi lanjutan dan segera memperbaruinya.
        </p>

        <h2>2. Ralat, Koreksi, dan Hak Jawab</h2>
        <ul>
          <li>Ralat, koreksi, dan hak jawab mengacu pada UU Pers, Kode Etik Jurnalistik, dan pedoman Dewan Pers.</li>
          <li>Ralat atau koreksi ditautkan langsung pada berita yang diperbaiki dan disertai waktu pemutakhiran.</li>
          <li>Pihak yang dirugikan dapat mengajukan hak jawab melalui halaman <Link href="/kontak">Kontak &amp; Hak Jawab</Link>.</li>
        </ul>

        <h2>3. Pencabutan Berita</h2>
        <p>
          Berita yang telah dipublikasikan tidak dapat dicabut karena alasan penyensoran dari
          pihak luar redaksi, kecuali terkait masalah SARA, kesusilaan, masa depan anak,
          pengalaman traumatik korban, atau pertimbangan khusus lain dari Dewan Pers.
        </p>

        <h2>4. Iklan dan Konten Bersponsor</h2>
        <p>
          Setiap konten berbayar, advertorial, atau kerja sama komersial wajib diberi penanda
          yang jelas seperti <em>&ldquo;Iklan&rdquo;</em>, <em>&ldquo;Advertorial&rdquo;</em>,
          atau <em>&ldquo;Konten Bersponsor&rdquo;</em> agar tidak membingungkan pembaca.
        </p>

        <h2>5. Hak Cipta</h2>
        <p>
          {SITE_NAME} menghormati hak cipta karya jurnalistik pihak lain dan mencantumkan sumber
          secara jelas pada setiap kutipan atau referensi resmi.
        </p>
      </div>
    </main>
  )
}
