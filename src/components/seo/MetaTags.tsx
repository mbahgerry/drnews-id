// CATATAN ARSITEKTUR:
// Next.js App Router punya Metadata API bawaan (fungsi generateMetadata di tiap page.tsx)
// yang JAUH lebih baik daripada menyisipkan <meta> tag manual di komponen seperti ini --
// karena otomatis di-dedupe, digabung dengan layout, dan dioptimasi Next.js sendiri.
//
// Logic-nya sudah dipusatkan di src/lib/seo.ts (fungsi buildMetadata), dipanggil dari
// setiap generateMetadata() di page.tsx artikel/kategori/dll. File ini sengaja
// dikosongkan sebagai komponen aktif -- disimpan sebagai penanda struktur & dokumentasi,
// supaya siapapun yang buka folder ini tahu ke mana logic SEO sebenarnya berada.
export {}
