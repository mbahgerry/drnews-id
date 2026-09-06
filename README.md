# dataradio.id — drnews-id (Versi Lengkap: Migrasi + AI + Redesign)

Ini adalah paket LENGKAP dan TERBARU project dataradio.id -- sudah mencakup semuanya:
1. Migrasi dari drnews-cms + drnews-frontend terpisah -> satu project gabungan
2. Fitur AI (Perbaiki dengan AI, Saran Kategori & Tag, Insight AI + section Trending)
3. Redesign visual: logo asli DR News, warna brand biru (#0257B2, dari logo asli),
   tipografi bold sans-serif ala id.mashable.com, hero dengan card overlay diagonal

**Kalau Mbah sudah punya folder `drnews-id` yang jalan dari sesi migrasi sebelumnya:
BACKUP folder itu, lalu TIMPA SELURUHNYA dengan isi paket ini** -- jangan coba merge
manual file per file, karena hampir semua file kena sentuh redesign ini.

## Cara Pasang

1. Backup folder `drnews-id` yang sudah ada (rename jadi `drnews-id-OLD` misalnya)
2. Extract paket ini jadi folder `drnews-id` yang baru
3. `npm install`
4. Salin `.env.local.example` -> `.env.local`, isi ulang semua value (contek dari
   `.env.local` folder lama Mbah yang di-backup tadi -- terutama `SANITY_API_READ_TOKEN`,
   `NEXT_PUBLIC_SANITY_PREVIEW_SECRET`, `SANITY_REVALIDATE_SECRET`, dan `ANTHROPIC_API_KEY`
   kalau sudah sempat diisi)
5. `npm run dev`

## Yang Berubah dari Versi Sebelumnya (Redesign)

- **Logo**: sekarang pakai gambar logo asli DR News (`public/images/logo-drnews.png`),
  bukan lagi teks "DATARADIO.ID"
- **Warna brand**: biru `#0257B2` (diambil dari logo asli), menggantikan merah yang
  sebelumnya salah asumsi
- **Tipografi**: semua judul sekarang bold sans-serif (bukan serif Playfair lagi) --
  diubah cukup lewat SATU baris di `globals.css` (`--font-serif` diarahkan ke font sans),
  jadi tidak perlu edit satu-satu file
- **Hero homepage**: ada card overlay dengan sudut dipotong diagonal (clip-path),
  meniru gaya id.mashable.com
- **Card artikel**: sudut tidak lagi membulat besar, sekarang minimalis dengan efek
  zoom halus saat gambar di-hover
- **Halaman detail artikel**: urutan dirombak jadi kategori (link kecil) -> judul
  raksasa -> dek/ringkasan -> baris penulis+tanggal+tombol share sejajar -> gambar -> isi
- **Footer**: sekarang pakai background gelap (`bg-ink`) sebagai "dark section" ala
  Mashable, bukan lagi putih polos

## Checklist Setelah Pasang

- [ ] Cek homepage: logo, hero dengan potongan diagonal, section kategori, breaking news
- [ ] Cek halaman detail artikel: urutan judul/dek/byline baru
- [ ] Cek Studio: 3 tombol AI (Perbaiki dengan AI, Saran Kategori & Tag, Buat Insight AI)
- [ ] Cek Preview Mode masih berfungsi
- [ ] Isi `ANTHROPIC_API_KEY` di `.env.local` kalau belum, untuk fitur AI

## Poin Teknis Penting (tetap berlaku dari versi sebelumnya)

- Schema artikel tetap `_type: 'post'` di balik layar (kompatibilitas data lama)
- Tag adalah document reference, bukan teks bebas
- API key Claude hanya dipakai di API Route server-side, tidak pernah ke browser/Studio
