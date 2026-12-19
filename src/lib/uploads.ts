import path from 'node:path'

// Direktori penyimpanan gambar lokal (di server Debian/Webmin di-mount sebagai volume Docker).
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads')

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB
