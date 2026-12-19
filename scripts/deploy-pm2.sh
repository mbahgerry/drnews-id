#!/bin/bash
# Script deploy/update rutin untuk dataradio.id (PM2 + Virtualmin + PostgreSQL)
# Jalankan setiap kali ada perubahan baru di repository Git.
#
# Contoh:
#   ./scripts/deploy-pm2.sh          # default tarik branch main
#   ./scripts/deploy-pm2.sh dev      # tarik branch tertentu

set -euo pipefail

BRANCH="${1:-main}"
cd "$(dirname "$0")/.."

echo "==> [1/6] Menarik kode terbaru dari branch '$BRANCH'..."
git pull origin "$BRANCH"

echo "==> [2/6] Memuat .env.production..."
if [ ! -f .env.production ]; then
  echo "ERROR: .env.production tidak ditemukan."
  exit 1
fi
set -a
# shellcheck disable=SC1091
source .env.production
set +a

mkdir -p "${UPLOAD_DIR:-$(pwd)/storage/uploads}"

echo "==> [3/6] Memasang dependensi..."
npm ci

echo "==> [4/6] Sinkronisasi Prisma Client & schema database..."
npx prisma generate
npx prisma db push

echo "==> [5/6] Production build Next.js..."
npm run build

echo "==> [6/6] Reload aplikasi di PM2..."
if pm2 describe drnews-id >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save

echo "==> Memeriksa health endpoint lokal..."
sleep 2
if curl -fsS http://127.0.0.1:3000/robots.txt >/dev/null; then
  echo "OK: drnews-id aktif di http://127.0.0.1:3000"
else
  echo "PERINGATAN: belum merespons di port 3000. Cek log: pm2 logs drnews-id"
  exit 1
fi
