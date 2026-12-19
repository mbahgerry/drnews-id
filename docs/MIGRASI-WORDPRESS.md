# Panduan Migrasi Artikel Lama dari WordPress ke PostgreSQL (`drnews-id`)

Script [migrate-from-wordpress.ts](../scripts/migrate-from-wordpress.ts) memindahkan **kategori, tag, penulis, artikel, dan gambar utama** dari WordPress REST API (`/wp-json/wp/v2/`) ke database **PostgreSQL** lewat Prisma, sekaligus membuat daftar **redirect `301`** agar SEO dan backlink lama tetap aman.

> **Aman secara default:** tanpa flag `--apply`, script hanya berjalan dalam mode **dry-run** (tidak menulis ke database atau mengunduh gambar).

---

## 1. Uji coba dulu (Dry-Run)

Pastikan `DATABASE_URL` dan `UPLOAD_DIR` sudah ada di `.env.production` (atau `.env.local`), lalu jalankan:

```bash
# Muat env file agar DATABASE_URL terbaca
set -a && source .env.production && set +a

# Cek 10 artikel pertama tanpa mengubah database
npm run db:migrate:wp -- --url=https://dataradio.id --limit=10
```

## 2. Jalankan migrasi sebenarnya

```bash
# Uji impor 10 artikel dulu
npm run db:migrate:wp -- --url=https://dataradio.id --limit=10 --apply

# Jika hasilnya sudah cocok di website & /admin, impor semua artikel
npm run db:migrate:wp -- --url=https://dataradio.id --apply
```

Opsi tambahan:
- `--skip-images`: lewati proses unduh gambar utama (tetap memakai URL gambar asli WordPress sementara waktu).
- `--redirects-out=wp-redirects.json`: menyimpan daftar pemetaan URL WordPress lama → `/artikel/[slug]` untuk aturan redirect `301` di Apache/Nginx Virtualmin.

## 3. Catatan Penting
- Script menggunakan `upsert` berdasarkan `slug`, jadi aman dijalankan ulang tanpa membuat artikel/kategori/tag ganda.
- Gambar utama yang berhasil diunduh disimpan ke `UPLOAD_DIR` dengan nama berbasis hash (`wp-<hash>.<ext>`) sehingga ikut ter-backup bersama server lokal Anda.
- Jalankan migrasi **sebelum** mengarahkan domain utama `dataradio.id` dari WordPress ke Next.js (selama WordPress masih bisa diakses via domain atau alamat sementara).
