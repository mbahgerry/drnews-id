# Patch: Header Sticky + Kategori Berdampingan

1 file baru + 2 file berubah, ditambah 1 file yang perlu DIHAPUS.

BARU: src/components/sections/CategoryColumn.tsx
BERUBAH:
- src/components/layout/Header.tsx (header sekarang `sticky top-0`, tetap menempel di atas saat scroll)
- src/app/(site)/page.tsx (kategori sekarang tampil sebagai kolom berdampingan -- 2 kategori BEDA per baris, masing-masing: 1 artikel dengan gambar + sisanya teks dengan garis pemisah)

HAPUS FILE INI (sudah tidak dipakai lagi, digantikan CategoryColumn):
- src/components/sections/CategorySection.tsx

## Cara Pasang
1. Hapus dulu `src/components/sections/CategorySection.tsx` dari project Mbah
2. Copy 3 file di paket ini ke lokasi yang sama, timpa yang sudah ada
3. Restart `npm run dev`
4. Cek: scroll ke bawah, pastikan header (logo+nav+cari) tetap menempel di atas.
   Cek juga section kategori -- sekarang 2 kategori beda tampil berdampingan.
