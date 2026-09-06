/** @type {import('next').NextConfig} */
const nextConfig = {
  // 'standalone' -> Next.js membundel semua node_modules yang benar-benar dipakai
  // ke dalam .next/standalone, sehingga image Docker final tidak perlu npm install lagi.
  // WAJIB ada supaya Dockerfile di folder docker/ bisa jalan dengan benar.
  output: 'standalone',

  // Menghilangkan header `X-Powered-By: Next.js`. Header ini tidak berguna bagi
  // pengunjung dan hanya memberi tahu penyerang framework & versi yang dipakai.
  poweredByHeader: false,

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
  // Diperlukan supaya Sanity Studio yang di-embed tidak dioptimasi ulang oleh Next.js
  transpilePackages: ['sanity', '@sanity/vision', 'styled-components'],
  eslint: {
    // Studio Sanity bawaan punya beberapa aturan lint yang beda, jangan sampai gagal build
    ignoreDuringBuilds: false,
  },

  // Header keamanan dipasang di level aplikasi, BUKAN cuma di nginx/drnews.conf.
  // Alasannya: kalau suatu saat aplikasi ini dijalankan tanpa Nginx di depannya
  // (development, staging, atau pindah ke platform lain), proteksinya tetap ikut.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {key: 'X-Content-Type-Options', value: 'nosniff'},
          {key: 'X-Frame-Options', value: 'SAMEORIGIN'},
          {key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'},
          {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()'},
        ],
      },
      {
        // Endpoint AI & webhook tidak boleh di-cache oleh CDN/proxy mana pun,
        // dan tidak boleh ikut muncul di hasil pencarian.
        source: '/api/:path*',
        headers: [
          {key: 'Cache-Control', value: 'no-store'},
          {key: 'X-Robots-Tag', value: 'noindex, nofollow'},
        ],
      },
      {
        // Halaman admin -- lapisan kedua selain metadata robots di studio/layout.tsx.
        source: '/studio/:path*',
        headers: [{key: 'X-Robots-Tag', value: 'noindex, nofollow'}],
      },
    ]
  },
}

export default nextConfig
