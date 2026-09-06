# dataradio.id — drnews-id (Versi Lengkap: Migrasi + AI + Redesign)

Ini adalah paket LENGKAP dan TERBARU project dataradio.id -- sudah mencakup semuanya:
1. Migrasi dari drnews-cms + drnews-frontend terpisah -> satu project gabungan
2. Fitur AI (Perbaiki dengan AI, Saran Kategori & Tag, Insight AI + section Trending)
3. Redesign visual: logo asli DR News, warna brand biru (#0257B2, dari logo asli),
   tipografi bold sans-serif ala id.mashable.com, hero dengan card overlay diagonal

Project ini sekarang sudah menjadi repository Git dengan riwayat commit -- jadi
**jangan lagi menimpa folder secara manual dari file zip**. Semua perubahan cukup
lewat `git pull` / `git checkout`, dan setiap perubahan bisa ditelusuri serta dibatalkan.

## Cara Pasang (development di lokal)

1. `npm install`
2. Salin `.env.local.example` -> `.env.local`, lalu isi nilainya:
   - `SANITY_API_READ_TOKEN` (izin baca -- untuk Preview/Draft Mode)
   - `SANITY_API_WRITE_TOKEN` (izin tulis -- untuk menyimpan pendaftar newsletter)
   - `NEXT_PUBLIC_SANITY_PREVIEW_SECRET` & `SANITY_REVALIDATE_SECRET` (string acak bebas)
   - `ANTHROPIC_API_KEY` (untuk 3 tombol AI di Studio)
3. `npm run dev`

## Perintah yang Tersedia

```bash
npm run dev        # development server
npm run build      # production build (sekaligus lint + typecheck)
npm start          # jalankan hasil build
npm run lint       # ESLint
npm run typecheck  # TypeScript tanpa emit
```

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

---

# Hasil Audit & Perbaikan (2026-09-06)

Bagian ini mencatat kesalahan yang ditemukan saat pemeriksaan menyeluruh dan bagaimana
masing-masing diperbaiki, supaya tidak terulang / tidak sengaja di-revert nanti.

## 1. Build gagal total — tag format lama

`next build` berhenti dengan `TypeError: Cannot read properties of null (reading 'slug')`.

Penyebabnya: 2 artikel lama masih menyimpan `tags` sebagai array string (`["dunia","wni"]`),
padahal schema sekarang mendefinisikannya sebagai referensi ke dokumen `tag`. Saat
di-dereference (`tags[]->`), string itu jadi `null` dan komponen React crash.

- **Kode**: semua dereference array di `src/lib/queries.ts` sekarang dibungkus
  `array::compact()`, jadi elemen null dibuang di sisi server. Build aman walau datanya
  belum dimigrasi.
- **Data**: jalankan `node scripts/migrate-string-tags.mjs` (dry run, tidak mengubah apa pun),
  lalu `SANITY_API_WRITE_TOKEN=xxx node scripts/migrate-string-tags.mjs --apply` untuk
  benar-benar memindahkan tag lama jadi dokumen `tag` + referensi. **Belum dijalankan** —
  butuh token tulis dan keputusan Mbah.

## 2. Sitemap tidak bisa diakses Google

`robots.txt` mengumumkan `/sitemap.xml`, tapi file-nya ada di `/api/sitemap.xml` — sekaligus
diblokir oleh aturan `Disallow: /api` di robots.txt yang sama. Route dipindah ke
`src/app/sitemap.xml/route.ts` dan sekarang juga memuat URL tag & penulis.

## 3. Halaman 404 mengembalikan status 200 (soft 404)

`src/app/loading.tsx` di level root membuat Suspense boundary global, sehingga Next.js
mengirim status `200 OK` sebelum `notFound()` sempat dipanggil. Slug tidak dikenal di
`/artikel`, `/kategori`, `/tag`, `/penulis` semuanya "404 di layar, 200 di HTTP".
File itu dihapus (lihat `src/app/README-loading.md`) dan diganti halaman 404 bergaya situs.

## 4. Judul halaman dobel nama situs

`title.template` di root layout sudah menambahkan `— Dataradio.id`, tapi halaman kategori/
tag/penulis/pencarian dan `buildMetadata()` menempelkannya lagi secara manual. Semua
sekarang mengembalikan judul murni saja.

## 5. Gambar di dalam isi artikel tidak pernah muncul

Schema mengizinkan blok gambar di `body`, tapi `<PortableText>` dipanggil tanpa
`components`, sehingga blok gambar diabaikan diam-diam. Ditambahkan
`src/components/ui/PortableTextBody.tsx` (gambar, caption, link internal/eksternal, blockquote).

## 6. Endpoint AI terbuka untuk umum

`/api/ai/*` bisa dipanggil siapa saja dari internet dan menghabiskan kuota
`ANTHROPIC_API_KEY`. Ditambahkan `src/lib/api-guard.ts`: pengecekan Origin, rate limit
per IP, dan pembatasan ukuran teks. Batasannya dijelaskan di komentar file tersebut.

## 7. Perbaikan lain

- Preview draft artikel yang **belum pernah dipublish** dulu selalu 404, karena
  `/api/draft` memverifikasi slug memakai client published-only. Sekarang pakai `previewClient`.
- `Header` menarik seluruh `HOMEPAGE_QUERY` di setiap halaman hanya untuk ticker breaking
  news — diganti `BREAKING_NEWS_QUERY` yang ringan.
- Homepage dulu membuang SEMUA artikel ber-toggle `isHeadline` dari kolom kategori
  (4 dari 7 artikel hilang). Sekarang yang dibuang hanya headline yang benar-benar tampil.
- `ShareButtons` membaca `window.location` saat render → hydration mismatch. Sekarang lewat `useEffect`.
- Webhook `/api/revalidate` tidak pernah menyegarkan halaman kategori/tag/penulis. Sudah ditambahkan.
- Embed YouTube: URL non-YouTube dulu tetap menghasilkan iframe rusak; sekarang di-skip.
- `urlFor()` melempar error kalau gambar kosong → diganti helper aman `imageUrl()`.
- `npm run lint` tidak pernah jalan (tidak ada config ESLint) → ditambahkan `eslint.config.mjs`.
- Konsistensi brand: logo Studio, `manifest.json`, dan contoh CSS artikel masih memakai
  merah `#B91C1C` dari desain lama → semuanya diseragamkan ke biru `#0257B2`.
- `nginx/drnews.conf`: `listen 443 ssl http2` (deprecated sejak nginx 1.25) → `http2 on;`.

---

# Audit Lanjutan — Prosedur & Kebersihan Kode

Pemeriksaan tahap kedua, fokus pada hal-hal yang "terasa janggal" atau menyalahi
prosedur meski tidak membuat aplikasi error.

## Keamanan & deployment

- **`.dockerignore` tidak ada** — `COPY . .` di `docker/Dockerfile` ikut menyalin
  `.env.local` (berisi `ANTHROPIC_API_KEY` dan token Sanity **asli**) ke dalam layer
  image builder. File `.dockerignore` sekarang memblokir seluruh `.env*`, `node_modules`,
  `.git`, dan `.next`.
- **Port 3000 terbuka ke internet** — `docker-compose.yml` mem-publish `3000:3000`
  (= `0.0.0.0`), sehingga pengunjung bisa melewati Nginx beserta seluruh SSL dan header
  keamanannya. Diubah jadi `127.0.0.1:3000:3000`.
- **Perpanjangan sertifikat SSL akan gagal** — blok `server` port 80 di Nginx me-redirect
  **semua** path ke HTTPS, termasuk `/.well-known/acme-challenge/` yang dipakai Certbot
  untuk verifikasi. Artinya `certbot renew` (tiap ~60 hari) gagal dan situs mendadak mati
  saat sertifikat kedaluwarsa. Ditambahkan pengecualian di atas aturan redirect.
- **Header keamanan** — ditambahkan di dua tempat: `nginx/drnews.conf` dan
  `next.config.mjs` (supaya tetap ikut kalau aplikasi dijalankan tanpa Nginx).
  `X-Powered-By: Next.js` dimatikan; `/api/*` dan `/studio/*` diberi `X-Robots-Tag: noindex`.
- **`docker/Dockerfile`** — `ENV HOSTNAME=0.0.0.0` dan telemetry dimatikan;
  `docker-compose.yml` diberi healthcheck.
- **`scripts/deploy.sh`** — `set -euo pipefail`, otomatis pindah ke root project apa pun
  direktori pemanggilnya, dan `docker image prune -f` supaya disk server tidak penuh
  oleh image lama tiap kali deploy.

## Form newsletter yang berbohong

Form di homepage menampilkan "email Mbah sudah tercatat" padahal **tidak mengirim data
ke mana pun** — semua email yang pernah diisi pengunjung hilang begitu saja.

Sekarang benar-benar berfungsi: `POST /api/newsletter` menyimpannya sebagai dokumen
`subscriber` di Sanity (muncul di Studio sebagai **"Pelanggan Newsletter"**), dengan
validasi format email, rate limit 5 percobaan / 10 menit per IP, dan `_id` deterministik
dari hash email supaya pendaftaran ulang tidak membuat data ganda.

Kalau `SANITY_API_WRITE_TOKEN` belum diisi, form akan berterus terang bahwa fiturnya
belum aktif — bukan pura-pura berhasil. Pengiriman email massal belum dibuat; daftarnya
tinggal diekspor dari Studio ke Mailchimp/Resend saat siap.

## Halaman & aset

- **`/artikel?page=999`** menampilkan grid kosong dengan status 200 (soft 404, sama seperti
  masalah `loading.tsx` sebelumnya) → sekarang 404, dan tiap halaman pagination punya
  `<link rel="canonical">` sendiri supaya tidak dianggap konten duplikat.
- **Situs tidak punya favicon sama sekali** → ditambahkan `src/app/icon.png` dan
  `src/app/apple-icon.png` (konvensi App Router, otomatis dapat tag `<link>` yang benar).
- **Ikon PWA di `manifest.json`** sebelumnya menunjuk logo landscape 1141×512 — bukan
  ikon persegi yang valid. Diganti `icon-192.png` & `icon-512.png` yang dibuat dari logo asli.
- **Folder kosong `public/images/favicon/`** dihapus.
- **`TwitterEmbed`** memakai `<a>` kosong tanpa teks: kalau script X/Twitter gagal dimuat
  (adblock, tweet dihapus), pembaca melihat blok kosong. Sekarang ada teks tautan.
- **`BreakingNews`** memakai index array sebagai React `key`; menyisipkan item baru di
  tengah daftar membuat React salah mencocokkan elemen. Sekarang pakai `_key` dari Sanity.

## Kode mati yang dihapus

Semuanya masih bisa diambil kembali dari commit baseline (`git show <commit>:<path>`):

| File | Alasan |
|---|---|
| `src/components/seo/MetaTags.tsx` | isinya cuma `export {}` — komentar, bukan kode |
| `src/components/seo/OpenGraph.tsx` | sama, isinya cuma `export {}` |
| `src/components/sections/TrendingNews.tsx` | duplikat `PopularSidebar` (query & tujuan sama), tidak dipakai |
| `src/components/sections/LatestNews.tsx` | tidak dipakai di halaman mana pun |
| `src/components/ui/ArticleList.tsx` | hanya dipakai oleh `LatestNews` di atas |
| `src/components/ui/AdSlot.tsx` | placeholder iklan, belum dipakai |
| `src/hooks/useArticles.ts` | tidak dipakai |
| `src/hooks/useScrollPosition.ts` | tidak dipakai |
| `src/styles/article-content.css` | tidak pernah di-import; seluruh isinya komentar |
| `PATCH-README.md` | catatan patch basi — menyuruh menghapus file yang sudah tidak ada |

Penjelasan yang tadinya "dititipkan" di `MetaTags.tsx`/`OpenGraph.tsx` sudah ada di
komentar `src/lib/seo.ts`, dan pengganti `article-content.css` adalah
`src/components/ui/PortableTextBody.tsx`.


---

# Membuat Tag Langsung dari Halaman Artikel

Sebelumnya field **Tags** di artikel hanya bisa MEMILIH tag yang sudah ada. Kalau
editor butuh tag baru, dia harus keluar dari artikel, buka menu "Tag", bikin dokumen
baru, isi judul, klik "Generate" untuk slug, simpan, lalu kembali lagi ke artikel.
Untuk kerja redaksi yang mengejar waktu, itu terlalu banyak langkah.

Sekarang field Tags memakai input kustom (`src/sanity/components/TagsInput.tsx`):

1. Ketik nama tag di kotaknya.
2. Kalau tag itu **sudah ada**, dia muncul di daftar — tinggal klik atau tekan Enter.
3. Kalau **belum ada**, muncul tombol **"+ Buat tag baru: ..."**. Klik tombolnya
   (atau tekan Enter) — dokumen `tag` dibuat otomatis lengkap dengan slug-nya, lalu
   langsung menempel ke artikel.
4. Tag yang sudah menempel tampil sebagai kotak kecil, klik ✕ untuk melepasnya.

Beberapa hal yang sudah diperhitungkan:

- **Tidak akan bikin tag kembar.** Sebelum membuat, sistem mengecek ulang ke database
  (bukan cuma ke daftar di layar) apakah sudah ada tag dengan slug atau judul yang sama
  — termasuk kalau editor lain baru membuatnya beberapa detik sebelumnya. Kalau ada,
  yang lama yang dipakai.
- **Slug dibuat dengan aturan yang sama** dengan `scripts/migrate-string-tags.mjs`,
  jadi tag dari Studio dan dari script migrasi bentuknya konsisten.
- **Tag dibuat langsung sebagai dokumen terbit** (bukan draft), supaya referensi dari
  artikel tidak memblokir tombol Publish.
- **Tautan tag tidak akan rusak.** GROQ di `src/lib/queries.ts` sekarang membuang tag
  yang tidak punya slug (`[defined(slug)]`) — sebelumnya tag semacam itu lolos dan
  menghasilkan tautan `/tag/undefined`.
