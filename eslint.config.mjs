import {dirname} from 'path'
import {fileURLToPath} from 'url'
import {FlatCompat} from '@eslint/eslintrc'

// package.json punya script "lint": "eslint", tapi sebelumnya TIDAK ada file konfigurasi
// ESLint sama sekali di project ini -- akibatnya `npm run lint` berhenti di prompt
// interaktif "How would you like to configure ESLint?" dan tidak pernah benar-benar jalan
// (termasuk kalau nanti dipanggil dari pipeline CI).
const compat = new FlatCompat({baseDirectory: dirname(fileURLToPath(import.meta.url))})

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'scripts/**'],
  },
  {
    rules: {
      // Data dari Sanity (Portable Text, image asset, dokumen webhook) bentuknya dinamis
      // dan memang dipakai sebagai `any` secara sadar di beberapa tempat.
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    // Custom Document Action di Sanity Studio adalah komponen React SUNGGUHAN --
    // Studio yang memanggilnya lewat React renderer-nya sendiri, sehingga pemakaian
    // useState/useToast/useClient di dalamnya sah dan memang pola resmi Sanity.
    // ESLint tidak bisa mengenalinya karena konvensi penamaan Sanity memakai huruf
    // kecil di awal (`previewAction`, bukan `PreviewAction`), jadi aturan ini
    // dimatikan KHUSUS di folder ini -- bukan di seluruh project.
    files: ['src/sanity/actions/**/*.{ts,tsx}'],
    rules: {
      'react-hooks/rules-of-hooks': 'off',
    },
  },
]

export default eslintConfig
