#!/bin/bash
# Script deploy sederhana untuk server Proxmox Jakarta Mbah.
# Jalankan di dalam VM/container yang sudah punya Docker & Docker Compose terpasang.
#
# CATATAN: script ini SENGAJA dibuat sederhana (bukan CI/CD otomatis dari GitHub Actions
# dulu) supaya Mbah paham betul tiap langkahnya secara manual sebelum nanti dioptimasi
# jadi otomatis. Konsisten dengan gaya belajar step-by-step yang Mbah pakai selama ini.

set -euo pipefail
# -e : berhenti kalau ada command gagal
# -u : berhenti kalau ada variable yang belum diset (typo nama variable ketahuan)
# -o pipefail : kegagalan di tengah pipeline tidak tertutupi oleh command terakhir

# Pindah ke root project apa pun direktori tempat script ini dipanggil.
# Versi sebelumnya mengasumsikan Mbah selalu menjalankannya dari root -- kalau
# tidak, pengecekan .env.production di bawah salah sasaran dan `cd docker` gagal.
cd "$(dirname "$0")/.."

echo "==> Menarik kode terbaru dari repository..."
git pull origin main

echo "==> Memastikan .env.production ada..."
if [ ! -f .env.production ]; then
  echo "ERROR: .env.production tidak ditemukan. Salin dari .env.production.example dan isi nilainya dulu."
  exit 1
fi

echo "==> Build & restart container Docker..."
docker compose -f docker/docker-compose.yml --env-file .env.production build
docker compose -f docker/docker-compose.yml --env-file .env.production up -d

echo "==> Membersihkan image lama yang sudah tidak terpakai..."
# Tanpa ini, tiap deploy meninggalkan image lama tanpa tag ("dangling") dan
# lama-lama disk server penuh.
docker image prune -f

echo "==> Selesai. Cek status container:"
docker compose -f docker/docker-compose.yml ps
