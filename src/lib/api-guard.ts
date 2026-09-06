import type {NextRequest} from 'next/server'

// Pengaman untuk API Route yang terbuka ke internet -- baik yang memanggil layanan
// berbayar (src/app/api/ai/*) maupun yang menerima input dari pengunjung anonim
// (src/app/api/newsletter).
//
// LATAR BELAKANG MASALAH: route /api/ai/* sebelumnya terbuka sepenuhnya -- siapa pun
// yang tahu alamatnya bisa mengirim request POST bertubi-tubi dan menghabiskan kuota
// ANTHROPIC_API_KEY milik Mbah, tanpa perlu login ke Studio sama sekali.
//
// Dua lapis pengaman di bawah ini:
//   1. Cek Origin -> request dari halaman web domain LAIN otomatis ditolak.
//   2. Rate limit per IP -> membatasi jumlah request dalam jendela waktu tertentu.
//
// CATATAN JUJUR soal batasannya: cek Origin tidak menghentikan penyerang yang memakai
// curl/script (header Origin bisa dipalsukan di luar browser), dan rate limit ini
// disimpan di memori proses -- artinya hitungannya ter-reset setiap container restart
// dan tidak dibagi kalau nanti aplikasi di-scale jadi lebih dari satu instance.
// Untuk sekarang (satu container di Proxmox) ini sudah memadai. Kalau nanti butuh
// jaminan lebih kuat, langkah berikutnya adalah verifikasi token sesi Sanity milik
// editor di sisi server, atau memindahkan rate limit ke Redis.

const MAX_BODY_CHARS = 60_000

type Bucket = {count: number; resetAt: number}
const buckets = new Map<string, Bucket>()

function clientIp(req: NextRequest): string {
  // Di belakang Nginx (lihat nginx/drnews.conf) IP asli pengunjung ada di X-Forwarded-For.
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}

export type GuardFailure = {message: string; status: number}

export type GuardOptions = {
  /** Nama bucket rate limit -- pisahkan per endpoint supaya kuotanya tidak saling makan. */
  scope: string
  /** Jumlah request maksimum dalam satu jendela waktu. */
  max: number
  /** Panjang jendela waktu dalam milidetik. */
  windowMs: number
  /** Pesan yang ditampilkan saat kuota habis. */
  tooManyMessage?: string
}

export function guardRequest(req: NextRequest, options: GuardOptions): GuardFailure | null {
  const origin = req.headers.get('origin')
  if (origin) {
    const host = req.headers.get('host')
    let originHost: string
    try {
      originHost = new URL(origin).host
    } catch {
      return {message: 'Origin request tidak valid', status: 403}
    }
    if (host && originHost !== host) {
      return {message: 'Request dari origin yang tidak diizinkan', status: 403}
    }
  }

  const key = `${options.scope}:${clientIp(req)}`
  const now = Date.now()
  const entry = buckets.get(key)

  if (!entry || now > entry.resetAt) {
    buckets.set(key, {count: 1, resetAt: now + options.windowMs})
  } else if (entry.count >= options.max) {
    return {
      message: options.tooManyMessage || 'Terlalu banyak permintaan, coba lagi sebentar lagi',
      status: 429,
    }
  } else {
    entry.count += 1
  }

  // Bersihkan entri kedaluwarsa sesekali supaya Map tidak tumbuh tanpa batas
  if (buckets.size > 1000) {
    for (const [k, v] of buckets) {
      if (now > v.resetAt) buckets.delete(k)
    }
  }

  return null
}

// Preset untuk endpoint AI: mahal per panggilan, jadi kuotanya ketat.
export function guardAiRequest(req: NextRequest): GuardFailure | null {
  return guardRequest(req, {
    scope: 'ai',
    max: 10,
    windowMs: 60_000,
    tooManyMessage: 'Terlalu banyak permintaan AI, coba lagi sebentar lagi',
  })
}

// Memotong teks yang dikirim ke Claude. Selain menahan biaya token, ini juga mencegah
// satu request raksasa dipakai untuk membebani server.
export function capText(value: unknown, max = MAX_BODY_CHARS): string {
  if (typeof value !== 'string') return ''
  return value.slice(0, max)
}
