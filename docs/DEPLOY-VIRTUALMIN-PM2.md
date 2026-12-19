# Panduan Setup & Deploy `dataradio.id` (PM2 + PostgreSQL + Webmin/Virtualmin)

Panduan ini menggunakan **arsitektur tanpa Docker** — paling ringan, hemat RAM, dan paling menyatu dengan pengelolaan SSL serta backup otomatis di **Webmin/Virtualmin**.

Arsitektur singkat:
- **Virtualmin (Apache/Nginx)**: memegang port `80`/`443` dan sertifikat SSL **Let's Encrypt**.
- **Next.js (`drnews-id`) via PM2**: berjalan internal di `127.0.0.1:3000`.
- **PostgreSQL**: memakai PostgreSQL bawaan server Debian/Virtualmin.
- **Gambar upload**: disimpan di folder persisten server (mis. `storage/uploads/`).

> **Penting sebelum cutover:** backup penuh folder WordPress dan database MariaDB lama di Virtualmin terlebih dahulu.

---

## 1. Persiapan di Debian & Virtualmin

### A. Pasang Node.js 20 LTS & PM2
Masuk ke SSH server Debian, lalu jalankan:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git curl
sudo npm install -g pm2
node -v
pm2 -v
```

### B. Aktifkan & buat database PostgreSQL di Virtualmin
1. Di **Virtualmin** → pilih domain `dataradio.id` → **Edit Virtual Server** → **Enabled features** → centang **PostgreSQL database** (kalau belum aktif) → **Save**.
2. Buka **Edit Databases** → tab **Create a new database** → buat database `drnews` (catat nama database, username, dan password-nya).

---

## 2. Clone & Siapkan `.env.production`

Masuk ke folder home virtual server Anda (contoh: `/home/dataradio/apps/drnews-id`):

```bash
mkdir -p ~/apps
cd ~/apps
git clone https://github.com/mbahgerry/drnews-id.git
cd drnews-id

# Jika ingin uji dari branch feat/self-hosted-prisma terlebih dahulu:
# git checkout feat/self-hosted-prisma

cp .env.local.example .env.production
nano .env.production
```

Isi minimal variabel berikut di `.env.production`:

```env
DATABASE_URL="postgresql://USER_DB:PASSWORD_DB@127.0.0.1:5432/drnews?schema=public"
UPLOAD_DIR="/home/dataradio/apps/drnews-id/storage/uploads"
NEXT_PUBLIC_SITE_URL="https://dataradio.id"

# Akun admin awal untuk login pertama ke /admin (segera ganti password kuat!)
SEED_ADMIN_EMAIL="admin@dataradio.id"
SEED_ADMIN_PASSWORD="GantiPasswordKuatDiSini!"
SEED_ADMIN_NAME="Redaksi Dataradio"

# Opsional: untuk fitur AI (jika dipakai)
ANTHROPIC_API_KEY=""
```

> **Catatan keamanan:** jangan pernah commit file `.env.production` ke Git. File tersebut sudah masuk daftar `.gitignore`.

---

## 3. Setup Pertama Kali

Jalankan script setup:

```bash
chmod +x scripts/setup-virtualmin.sh scripts/deploy-pm2.sh
./scripts/setup-virtualmin.sh
```

Script ini akan otomatis:
1. Mengecek Node.js 20+ & PM2.
2. Memastikan `.env.production` dan folder `UPLOAD_DIR` siap.
3. Menjalankan `npm ci`.
4. Menjalankan `prisma generate`, `prisma db push`, dan `npm run db:seed` (membuat akun admin, kategori `Daerah`, `Nasional`, `Dunia`, dll.).
5. Menjalankan `npm run build`.
6. Menjalankan aplikasi dengan **PM2** di `127.0.0.1:3000`.

Agar PM2 otomatis hidup saat server reboot, jalankan sekali:

```bash
pm2 startup
# Salin & jalankan perintah sudo yang dicetak oleh PM2 di layar
pm2 save
```

---

## 4. Atur Reverse Proxy di Virtualmin

### Jika Virtualmin memakai **Apache** (default Virtualmin)
1. Buka **Virtualmin** → `dataradio.id` → **Web Configuration** → **Configure Website** → **Edit Directives** (lakukan untuk HTTP port 80 & SSL port 443).
   *(Atau gunakan menu **Web Configuration** → **Proxy Paths** → path `/` ke `http://127.0.0.1:3000/`.)*
2. Pastikan modul `proxy`, `proxy_http`, dan `headers` aktif:
   ```bash
   sudo a2enmod proxy proxy_http headers rewrite
   sudo systemctl reload apache2
   ```
3. Pastikan blok VirtualHost SSL memuat:
   ```apache
   ProxyPreserveHost On
   ProxyRequests Off
   # Biarkan verifikasi Certbot/Let's Encrypt tetap ditangani Virtualmin
   ProxyPass /.well-known/ !
   ProxyPass / http://127.0.0.1:3000/
   ProxyPassReverse / http://127.0.0.1:3000/
   RequestHeader set X-Forwarded-Proto "https"
   ```

### Jika Virtualmin memakai **Nginx**
Di dalam blok `server` HTTPS (`443`), arahkan ke `127.0.0.1:3000` (biarkan `/.well-known/` tetap lokal untuk SSL):

```nginx
location ^~ /.well-known/ {
    try_files $uri =404;
}

location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

---

## 5. Update / Deploy Rutin

Setiap kali ada perubahan baru yang sudah di-push ke GitHub:

```bash
cd ~/apps/drnews-id
./scripts/deploy-pm2.sh          # default branch main
# atau: ./scripts/deploy-pm2.sh feat/self-hosted-prisma
```

---

## 6. Perintah Harian & Backup

```bash
pm2 status              # cek status aplikasi
pm2 logs drnews-id      # lihat log error / akses
pm2 restart drnews-id   # restart manual
```

**Yang wajib masuk jadwal backup Virtualmin:**
1. Database PostgreSQL `drnews` (bisa langsung lewat **Virtualmin** → **Backup and Restore** → **Scheduled Backups**).
2. Folder gambar upload: `/home/dataradio/apps/drnews-id/storage/uploads`.
3. File `.env.production` (simpan salinan aman di luar server).

---

## 7. Alternatif Docker (opsional)

Jika suatu saat ingin berpindah ke Docker di server lain (RAM ≥ 4 GB), gunakan konfigurasi [docker/docker-compose.yml](../docker/docker-compose.yml) dan script [scripts/deploy.sh](../scripts/deploy.sh). Tetap gunakan Reverse Proxy Virtualmin/Nginx menuju `http://127.0.0.1:3000`.
