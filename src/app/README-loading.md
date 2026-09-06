# Kenapa tidak ada `src/app/loading.tsx`

File `src/app/loading.tsx` (spinner global) **sengaja dihapus**, jangan ditambahkan lagi
di level root tanpa memahami efek sampingnya.

## Masalahnya

`loading.tsx` membuat React Suspense boundary di sekeliling SELURUH aplikasi. Akibatnya
Next.js langsung mengirim shell HTML ke browser (beserta status `200 OK`) sebelum kode
halaman selesai berjalan. Padahal `notFound()` baru dipanggil SETELAH data dari Sanity
diambil — pada saat itu header HTTP sudah terlanjur terkirim.

Hasilnya: halaman `/kategori/slug-ngaco`, `/tag/slug-ngaco`, `/penulis/slug-ngaco`, dan
`/artikel/slug-ngaco` menampilkan tampilan 404 di layar, tapi mengembalikan **status
HTTP 200** ke crawler. Google membacanya sebagai "soft 404" — halaman kosong itu tetap
di-index dan menggerus kualitas SEO seluruh domain.

Setelah file itu dihapus, keempat route tersebut mengembalikan `404` yang benar
(sudah diverifikasi dengan `curl -o /dev/null -w '%{http_code}'`).

## Kalau nanti tetap ingin ada indikator loading

Taruh `loading.tsx` **per-segment**, dan HANYA di segment yang tidak pernah memanggil
`notFound()` — misal `src/app/(site)/cari/loading.tsx`. Jangan di root.
