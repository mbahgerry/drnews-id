/** @type {import('next').NextConfig} */
const nextConfig = {
  // 'standalone' -> Next.js membundel semua node_modules yang benar-benar dipakai
  // ke dalam .next/standalone, sehingga image Docker final tidak perlu npm install lagi.
  // WAJIB ada supaya Dockerfile di folder docker/ bisa jalan dengan benar.
  output: 'standalone',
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
}

export default nextConfig
