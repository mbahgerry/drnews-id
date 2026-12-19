#!/bin/bash
# Script setup pertama kali untuk dataradio.id (drnews-id) di Debian + Webmin/Virtualmin
# Stack: Node.js 20+ + PM2 + PostgreSQL bawaan Virtualmin (tanpa Docker)
#
# Cara pakai:
#   chmod +x scripts/setup-virtualmin.sh scripts/deploy-pm2.sh
#   ./scripts/setup-virtualmin.sh

set -euo pipefail

cd "$(dirname "$0")/.."
APP_DIR="$(pwd)"

echo "==> [1/6] Memeriksa Node.js & PM2..."
if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js belum terpasang."
  echo "Pasang Node.js 20 LTS dulu, contoh:"
  echo "  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -"
  echo "  sudo apt-get install -y nodejs"
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "ERROR: Versi Node.js minimal 20 (saat ini: $(node -v))."
  exit 1
fi
echo "    Node.js OK: $(node -v)"

if ! command -v pm2 >/dev/null 2>&1; then
  echo "    PM2 belum terpasang. Memasang global dengan npm..."
  npm install -g pm2
fi
echo "    PM2 OK: $(pm2 -v)"

echo "==> [2/6] Memeriksa file .env.production..."
if [ ! -f .env.production ]; then
  echo "ERROR: .env.production belum ada."
  echo "Salin dari .env.local.example lalu sesuaikan DATABASE_URL, NEXT_PUBLIC_SITE_URL,"
  echo "SEED_ADMIN_EMAIL, dan SEED_ADMIN_PASSWORD:"
  echo "  cp .env.local.example .env.production"
  exit 1
fi

# Pastikan variabel environment dimuat agar Prisma CLI bisa membaca DATABASE_URL
set -a
# shellcheck disable=SC1091
source .env.production
set +a

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL belum diisi di .env.production."
  exit 1
fi

UPLOAD_DIR="${UPLOAD_DIR:-$APP_DIR/storage/uploads}"
mkdir -p "$UPLOAD_DIR"
echo "    Folder upload siap: $UPLOAD_DIR"

echo "==> [3/6] Memasang dependensi (npm ci)..."
npm ci

echo "==> [4/6] Generate Prisma Client, sinkron schema, dan seed awal..."
npx prisma generate
npx prisma db push
npm run db:seed

echo "==> [5/6] Menjalankan production build Next.js..."
npm run build

echo "==> [6/6] Menjalankan aplikasi dengan PM2..."
if pm2 describe drnews-id >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save

echo ""
echo "==> Setup selesai!"
echo "    Cek status : pm2 status"
echo "    Cek log    : pm2 logs drnews-id"
echo "    Autostart  : jalankan perintah dari 'pm2 startup' jika belum pernah."
echo "    Selanjutnya: atur Reverse Proxy di Virtualmin ke http://127.0.0.1:3000"
