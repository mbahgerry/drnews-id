# Roadmap & Checklist Pengembangan Dataradio.id (`drnews-id`)

Terakhir diperbarui: 31 Desember 2026  
Dokumen ini menjadi checkpoint agar semua ide, perbaikan, dan rencana fitur AI/produk tidak terlewat.

---

## A. Sudah Selesai (Commit `3c6fff1`)
- [x] Header keamanan `X-Robots-Tag: noindex, nofollow` untuk `/admin/:path*`
- [x] Feed RSS 2.0 di `/rss.xml` + link autodiscovery di `layout.tsx`
- [x] Alur redaksi 4 status: `DRAFT`, `IN_REVIEW`, `SCHEDULED`, `PUBLISHED` (termasuk auto-tayang saat `publishedAt <= sekarang`)
- [x] GitHub Actions CI (`.github/workflows/ci.yml`): `db:generate`, `typecheck`, `lint`, `build`
- [x] Pembersihan total sisa arsitektur & dependency Sanity
- [x] Model database `MediaItem`, halaman `/admin/media`, API `/api/admin/media` (sync file lama, cari, edit alt/caption, salin URL, hapus)
- [x] Modal picker **Pilih dari Media Library** di dalam Editor Berita (auto-fill URL & keterangan/caption)
- [x] Tampilan `<figcaption>` keterangan gambar di bawah foto utama artikel publik & live preview di editor
- [x] Filter bot & deduplikasi sesi pada `viewCount` (`POST /api/views` + `ViewTracker`)

---

## B. Perbaikan & Fitur Redaksi / Produk
- [x] **Catatan Revisi Redaktur** — kolom/pesan catatan di editor saat redaktur mengembalikan naskah `IN_REVIEW` ke wartawan + badge `Ada Revisi` di dashboard
- [x] **Live Player Streaming Radio DRFM** — sticky mini audio player di tepi bawah (kiri/kanan, tersimpan di `localStorage`), tersembunyi dan muncul saat hover/kursor atau klik, tidak putus saat pindah halaman (`NEXT_PUBLIC_RADIO_STREAM_URL`)
- [x] **Kirim Newsletter Otomatis** — API `/api/admin/newsletter/send` (Resend API via BCC + pratinjau aman) & UI di `/admin/redaksi`
- [ ] **Service Worker PWA (`sw.js`)** — dukungan offline dasar & stabilitas install di HP (`manifest.json` sudah ada)
- [x] **Komentar / Reaksi Pembaca** — tombol reaksi (`like`, `helpful`, `insightful`, `surprised`), form komentar publik (rate-limited, antrean moderasi `PENDING`), dan halaman moderasi `/admin/komentar`
- [ ] **Automated Testing** — unit test (`vitest`) & E2E (`playwright`) untuk alur kritis (login, RBAC 3 peran, workflow status, upload media)
- [ ] **Analytics & Error Monitoring** — integrasi Plausible/Umami/GA4 dan error tracking (Sentry)

---

## C. Fitur AI (Menggunakan fondasi `src/lib/ai.ts` Gemini / Claude)

### Sudah Ada
- [x] Improve / rapikan artikel (`/api/ai/improve`)
- [x] Generate Insight (`/api/ai/insight`)
- [x] Saran Kategori & Tag (`/api/ai/suggest-taxonomy`)

### Untuk Redaksi (Internal)
- [x] **Panel Distribusi & SEO AI** — 1 klik generate:
  - 3–5 alternatif judul (informatif, SEO Google, menarik untuk medsos)
  - `metaTitle` & `metaDescription` otomatis
  - Caption Instagram/TikTok/Facebook, thread X, dan broadcast WhatsApp/Telegram
  - **Skrip Bacaan Penyiar Radio DRFM** (30–60 detik gaya lisan on-air)
- [x] **Cek Kualitas Redaksi AI (PUEBI & 5W+1H)** — validasi kelengkapan berita, typo, dan kepatuhan Pedoman Media Siber sebelum masuk `IN_REVIEW`
- [x] **Generator Alt Text & Caption Gambar (Vision)** — saran teks alt SEO & keterangan foto otomatis via `/api/ai/image-caption`
- [x] **Asisten Rangkum Siaran Pers / Catatan Lapangan** — ubah teks mentah jadi draf berita siap sunting via `/api/ai/press-release`

### Untuk Pembaca (Publik)
- [x] **Kotak Ringkasan 3 Poin ("Intinya")** di bagian atas halaman artikel untuk pembaca HP (`/api/articles/[slug]/summary` dengan cache & fallback ekstraktif)
- [x] **Audio Berita (*Text-to-Speech* / "Dengarkan Berita")** — Web Speech API bawaan browser (`id-ID`) dengan kontrol play/pause/stop & kecepatan (`1x`, `1.25x`, `1.5x`)
- [x] **Rekomendasi Berita Terkait Berbasis Makna** — skoring kesamaan kata kunci Bahasa Indonesia (stopword-filtered), tag, dan kategori di `getArticleBySlug()`

### Khusus Studio Radio DRFM (Cocok untuk PC AI Studio Lokal)
- [ ] **Transkrip Audio Wawancara / Siaran → Draf Artikel Berita** — upload audio dari studio, transkrip dengan Whisper/Gemini Audio, lalu ubah jadi draf di `/admin/artikel/baru`

---

## D. Checklist Deploy Produksi (Pengingat)
- [ ] `git pull` di server produksi
- [ ] `npm install` (sinkron setelah hapus Sanity)
- [ ] `npm run db:push` (menerapkan enum `IN_REVIEW`, `SCHEDULED`, dan tabel `MediaItem`)
- [ ] `npm run build` & restart service (PM2 / Docker)
- [ ] Cek endpoint baru: `/rss.xml`, `/admin/media`, dan header `X-Robots-Tag` di `/admin`
