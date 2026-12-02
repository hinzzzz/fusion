# FUZION — Lab Assistant Selection Engine

Sistem pendukung keputusan seleksi Asisten Laboratorium Komputer memakai **Fuzzy Tsukamoto**: fuzzifikasi → α tiap rule (AND = MIN, OR = MAX) → z tiap rule dari invers fungsi keanggotaan output yang monoton → defuzzifikasi rata-rata terbobot `z* = Σ(α·z) / Σα`. Kategori keputusan ditentukan dari batas z* (Sangat Layak ≥ 80, Layak ≥ 65, Dipertimbangkan ≥ 50, selain itu Tidak Layak; lihat `Fuzzy::BANDS`).
Stack: PHP native (PDO) · MySQL · Vanilla JS · Chart.js · Lucide.

## Fitur
Dashboard · Candidate Pool (CRUD, upload Excel/CSV, card/tabel, sort, filter, pagination) · Fuzzy Playground (wizard 5 tahap: Data masukan → Fuzzifikasi → Inferensi → Defuzzifikasi → Hasil rekomendasi) · Rule Studio · Ranking Arena · Decision Report (cetak, PDF, CSV, Excel) · Settings.
Seluruh skor dihitung oleh mesin fuzzy di `src/Fuzzy.php`; himpunan fuzzy dan rule dibaca dari database.

## Catatan Tsukamoto
Himpunan output (Kelayakan) harus **monoton**: `left` = turun, `right` = naik (Tidak Layak 20→45, Dipertimbangkan 40→60, Layak 55→75, Sangat Layak 75→100). Parameternya bisa diubah di **Settings**; tipe tri/trap tidak bisa dipakai pada output.
Database lama (Mamdani) dimigrasi otomatis saat aplikasi dibuka, atau jalankan `database/migrate_tsukamoto.sql`.

## Cara Menjalankan

> **Catatan:** **GitHub Pages tidak bisa dipakai** untuk menjalankan FUZION karena GitHub Pages hanya mendukung situs statis (HTML/CSS/JS), sedangkan FUZION membutuhkan **PHP** dan **MySQL**.

### 1) XAMPP (Lokal)
1. Salin atau clone folder proyek ke `htdocs/` (mis. `C:\xampp\htdocs\fuzion`).
2. Jalankan **Apache** dan **MySQL** dari XAMPP Control Panel.
3. Buka `http://localhost/fuzion/install.php` lalu klik **Install / Reset Database** (default database `fuzion`, user `root`, password kosong; `ALLOW_INSTALL` otomatis `true` di `localhost`/`127.0.0.1`).
4. Login menggunakan `admin` / `admin123`, lalu segera ganti password di menu **Settings**.

### 2) Docker
```bash
docker compose up --build
```
Buka `http://localhost:8080/install.php` (atau klik **Install / Reset Database**; `docker-compose.yml` sudah menyetel `ALLOW_INSTALL="true"` secara eksplisit), lalu login di `http://localhost:8080/login.php`.

### 3) GitHub Codespaces
1. Di halaman repositori GitHub, klik **Code → Codespaces → Create codespace on main**.
2. Tunggu container Docker selesai dibangun (`.devcontainer/devcontainer.json` memakai `docker-compose.yml`).
3. Port `8080` akan diteruskan otomatis; buka `/install.php` untuk inisialisasi database, lalu login. Port dapat diatur ke *Public* bila ingin dipakai untuk demo.

### 4) Hosting PHP + MySQL (Deploy Otomatis via FTP / GitHub Actions)
Workflow `.github/workflows/deploy-ftp.yml` hanya berjalan pada branch `main` (saat `push` ke `main` atau dijalankan manual lewat **Actions → workflow_dispatch** dari branch `main`).

1. Di panel hosting (cPanel/DirectAdmin/hPanel): buat database MySQL, user database, serta akun FTP, lalu catat detail koneksinya.
2. Di repositori GitHub, buka **Settings → Secrets and variables → Actions** dan isi:
   - **Secrets** (tab *Secrets*):
     - `FTP_SERVER` — host/alamat server FTP hosting Anda
     - `FTP_USERNAME` — username akun FTP
     - `FTP_PASSWORD` — password akun FTP
     - `DB_HOST` — host database MySQL (umumnya `localhost` atau host dari panel hosting)
     - `DB_NAME` — nama database MySQL lengkap (mis. `u123_fuzion`)
     - `DB_USER` — username database MySQL
     - `DB_PASS` — password database MySQL
   - **Variables** (tab *Variables*):
     - `ALLOW_INSTALL` — default di workflow adalah `'false'` (aman). Untuk instalasi awal, isi sementara `'true'`, jalankan deploy, lalu setelah selesai **wajib** ubah kembali ke `'false'` dan jalankan ulang deploy agar installer terkunci.
     - `FTP_DIR` *(opsional)* — folder tujuan upload di server FTP (default `/public_html/`).
3. Push ke branch `main` (atau jalankan workflow secara manual di tab **Actions**). Workflow akan membuat `config.local.php` dari Secrets dan mengunggah file via FTP.
4. Saat `ALLOW_INSTALL` disetel `'true'`, buka `https://domainanda/install.php` → klik **Install / Reset Database** → login dengan `admin` / `admin123` dan ganti password di **Settings**.
5. **Wajib:** ubah Variable `ALLOW_INSTALL` menjadi `'false'`, lalu jalankan ulang workflow **Deploy ke hosting PHP (FTP)** supaya `install.php` dinonaktifkan di server produksi.

## Konfigurasi
Prioritas pembacaan konfigurasi di `config.php`:
1. `config.local.php` (diabaikan git via `.gitignore`; lihat `config.local.php.example`)
2. Environment variables (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, `ALLOW_INSTALL`)
3. Default XAMPP (`localhost`, `fuzion`, `root`, password kosong). Khusus `ALLOW_INSTALL`, default-nya hanya `true` bila diakses dari host lokal (`localhost`/`127.0.0.1`), dan `false` untuk host lainnya.

## Keamanan
- Ganti password default `admin123` segera setelah install.
- Set `ALLOW_INSTALL=false` setelah instalasi (installer menghapus & membuat ulang semua tabel).
- `.htaccess` memblokir akses langsung ke `src/`, `database/`, file `.sql` dan konfigurasi (butuh Apache dengan `AllowOverride`).
- Aktifkan HTTPS di server produksi; cookie sesi otomatis `secure` bila HTTPS terdeteksi.

## Struktur
```
api/index.php     router API JSON      src/Fuzzy.php  mesin Tsukamoto
src/Db.php        koneksi PDO          database/schema.sql  skema + data demo
assets/           CSS & JS             install.php · login.php · index.php
```
Data bawaan adalah **data demo/dummy** — hapus sebelum memakai data asli.

Lisensi: MIT
