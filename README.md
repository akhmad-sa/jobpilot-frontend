# JobPilot Frontend (`/opt/website/jobpilot/`)

Antarmuka web utama untuk **JobPilot**, platform intelijen pencarian kerja personal yang terintegrasi dengan layanan backend FastAPI (`jobpilot-api`) dan orkestrasi otomatis (`jobpilot-n8n`)[cite: 10].

---

## 1. Arsitektur & Batasan Sumber Daya

* **Stack Teknologi:** Next.js (App Router), TypeScript, dan Tailwind CSS[cite: 10].
* **Mode Keluaran (*Standalone Output*):** Wajib mengaktifkan `output: "standalone"` pada `next.config.mjs` untuk meminimalkan ukuran *build* dan menjaga konsumsi memori *runtime* di kisaran **80–120 MB**[cite: 10].
* **Batasan Kontainer Docker (`jobpilot-web`):**
  * **Memory Limit:** `350 MB` (`mem_limit: 350m`)
  * **Memory Reservation:** `192 MB` (`mem_reservation: 192m`)
  * **Jaringan Docker:** Terhubung ke jaringan eksternal `docker_web_network` untuk perutean SSL/TLS melalui reverse proxy **Caddy**[cite: 10, 15].
* **Perutean Domain:**
  * **Pengembangan Lokal:** `https://jobpilot.nys.localhost` (menghubungi `https://api.jobpilot.nys.localhost/api/v1`)[cite: 8, 9]
  * **Produksi VPS:** `https://jobpilot.nys.co.id` (menghubungi `https://api.jobpilot.nys.co.id/api/v1`)[cite: 9, 10]

---

## 2. Struktur Direktori

```text
/opt/website/jobpilot/
├── app/                     # Next.js App Router (Halaman Dashboard, /login, /auth/callback)
├── components/              # Komponen UI reusable & AuthGuard
├── hooks/                   # Custom React hooks
├── lib/                     # Utilitas klien API & manajemen sesi token (auth.ts)
├── public/                  # Aset statis publik
├── styles/                  # Konfigurasi gaya global & Tailwind CSS
├── tests/                   # Automated E2E & Security tests (Playwright)
├── middleware.ts            # Server-side route guard sebelum halaman dirender
├── Dockerfile               # Multi-stage Docker build (standalone mode)
├── docker-compose.yml       # Definisi layanan kontainer jobpilot-web
├── package.json             # Dependensi & skrip NPM
└── .env.example             # Template variabel environment
```[cite: 8, 10, 12, 15]

---

## 3. Alur Autentikasi & Proteksi Rute

Aplikasi menerapkan mekanisme autentikasi hibrida (Google OAuth2 + kredensial email/kata sandi) serta perlindungan rute dua lapis[cite: 8]:

1. **Login & OAuth2 Callback:**
   * **`/login` (`app/login/page.tsx`):** Menyediakan opsi masuk via **Continue with Google (Gmail Sync)** (mengarahkan langsung ke endpoint OAuth2 backend untuk menghindari pembatasan CORS `fetch`) maupun formulir email & kata sandi[cite: 8].
   * **`/auth/callback` (`app/auth/callback/page.tsx`):** Menangkap parameter `?token=<JWT>` dari backend, menyimpannya ke `localStorage` (`jobpilot_token`) dan cookie `jobpilot_session` (berlaku 7 hari), lalu mengarahkan pengguna ke Dashboard utama (`/`)[cite: 8].
2. **Proteksi Rute Dua Lapis:**
   * **Server-Side (`middleware.ts`):** Mencegat setiap permintaan sebelum halaman dirender; pengguna tanpa cookie `jobpilot_session` otomatis diarahkan ke `/login?redirect=<path>`[cite: 8].
   * **Client-Side (`components/AuthGuard.tsx`):** Memvalidasi keaslian token sesi ke `GET /api/v1/auth/me` sebelum menampilkan komponen Dashboard, serta membersihkan cookie/token jika tidak valid[cite: 8].

---

## 4. Inisiasi & Pengoperasian

### A. Konfigurasi Environment
Salin `.env.example` menjadi `.env` di `/opt/website/jobpilot/` dan sesuaikan URL API target[cite: 9, 12]:

```env
# Public API URL (diakses oleh browser melalui Caddy reverse proxy)
NEXT_PUBLIC_API_URL=[https://api.jobpilot.nys.localhost/api/v1](https://api.jobpilot.nys.localhost/api/v1)
# Untuk deployment VPS produksi, gunakan:
# NEXT_PUBLIC_API_URL=[https://api.jobpilot.nys.co.id/api/v1](https://api.jobpilot.nys.co.id/api/v1)

# Internal API URL (untuk komunikasi SSR antar-kontainer Docker)
INTERNAL_API_URL=http://jobpilot-api:8000/api/v1
```[cite: 9]

*(Catatan: `NEXT_PUBLIC_API_URL` disuntikkan saat proses `docker build` melalui `build.args` di `docker-compose.yml`[cite: 15]. Jika mengubah nilai ini, jalankan ulang `docker compose build`[cite: 15].)*

### B. Menjalankan via Docker Compose (Lokal & Produksi)
Pastikan layanan inti backend (`/opt/jobpilot/`) dan jaringan `docker_web_network` sudah aktif terlebih dahulu[cite: 10, 15]:

```bash
cd /opt/website/jobpilot
docker compose up -d --build jobpilot-web
```[cite: 8]

### C. Pengembangan Lokal Tanpa Kontainer (Opsional)
```bash
npm install
npm run dev
```[cite: 8]

---

## 5. Pengujian Otomatis (Playwright E2E Security Suite)

Pengujian otomatis dijalankan di lingkungan host/WSL2 (di luar kontainer `jobpilot-web`) agar tidak membebani batas memori 350 MB kontainer[cite: 8]:

```bash
# Instalasi awal Playwright (jika belum terpasang)
npm init playwright@latest -- --yes --quiet --lang=ts --test-dir=tests --no-examples

# Jalankan pengujian proteksi rute & integritas sesi
npm run test:security
```[cite: 8]

Skenario yang diuji dalam `tests/security-auth.spec.ts` meliputi pemblokiran akses tanpa sesi (*unauthenticated bypass*), deteksi manipulasi cookie/token palsu, serta validasi penolakan token tidak sah oleh backend API[cite: 8].