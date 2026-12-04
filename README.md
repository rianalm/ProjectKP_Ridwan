# ProjectKP — Sistem POS & QR Table Ordering

Sistem pemesanan terintegrasi untuk restoran, dibangun sebagai proyek Kerja Praktik (KP) Sistem Informasi. Menggabungkan dua jalur pemesanan — **Self-Order via QR** (customer scan meja) dan **POS Manual** (kasir input langsung) — ke satu order queue terpusat dengan update real-time.

---

## Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────────┐
│  Customer App (port 5173)   POS / Admin App (port 5174)     │
│  React + Vite + Tailwind    React + Vite + Tailwind         │
└──────────────────────┬─────────────────┬────────────────────┘
                       │   HTTP + WS     │
              ┌────────▼─────────────────▼───────┐
              │   Express.js API  (port 5000)     │
              │   REST + Socket.io + Midtrans     │
              └────────────────┬──────────────────┘
                               │
                    ┌──────────▼──────────┐
                    │  PostgreSQL (5432)  │
                    │   Prisma ORM        │
                    └─────────────────────┘
```

### Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend Customer | React 18 + Vite + Tailwind CSS |
| Frontend POS/Admin | React 18 + Vite + Tailwind CSS + Recharts |
| Backend | Node.js + Express.js + TypeScript |
| Realtime | Socket.io |
| Database | PostgreSQL (dikelola via pgAdmin4) |
| ORM | Prisma v5 |
| Payment | Midtrans Snap API (Sandbox) |
| Auth | JWT + Role-Based Access Control |

---

## Struktur Monorepo

```
ProjectKP/
├── apps/
│   ├── backend/          # Express API server
│   ├── customer-web/     # Aplikasi pemesanan via QR (mobile-first)
│   └── pos-web/          # POS kasir + kitchen display + admin dashboard
├── packages/
│   └── shared/           # Shared types & constants
├── docs/                 # Dokumentasi tambahan
└── README.md
```

---

## Prasyarat

Pastikan sudah terinstall:

- **Node.js** v18 atau lebih baru (project ini menggunakan v24)
- **npm** v9+
- **PostgreSQL** (aktif di port 5432, dikelola via pgAdmin4)
- Database `ProjectKP` sudah dibuat di pgAdmin4

---

## Setup & Menjalankan Project

### 1. Clone / buka project

```bash
cd C:\ProjectKP
```

### 2. Install dependencies backend

```bash
cd apps/backend
npm install
```

### 3. Konfigurasi environment backend

File `.env` sudah tersedia di `apps/backend/.env`. Sesuaikan jika perlu:

```env
DATABASE_URL="postgresql://postgres:Ridwan123b@localhost:5432/ProjectKP?schema=public"
JWT_SECRET=projectkp_dev_secret_jwt_2024_change_in_prod
MIDTRANS_SERVER_KEY=SB-Mid-server-XXXXXXXX   # isi dari Midtrans dashboard
MIDTRANS_CLIENT_KEY=SB-Mid-client-XXXXXXXX   # isi dari Midtrans dashboard
```

### 4. Jalankan migrasi database

```bash
# dari folder apps/backend
npx prisma migrate dev
```

### 5. Seed data awal

Membuat user admin/kasir/dapur, 10 meja, 14 menu, dan pengaturan default:

```bash
npx ts-node prisma/seed.ts
```

**Akun default setelah seed:**

| Email | Password | Role |
|---|---|---|
| admin@projectkp.com | admin123 | Admin |
| kasir@projectkp.com | kasir123 | Kasir |
| dapur@projectkp.com | dapur123 | Dapur |

### 6. Install dependencies frontend

```bash
# customer-web
cd apps/customer-web && npm install

# pos-web
cd apps/pos-web && npm install
```

### 7. Jalankan semua service

Buka **3 terminal terpisah**:

```bash
# Terminal 1 — Backend API
cd apps/backend
npx ts-node-dev --respawn --transpile-only src/server.ts

# Terminal 2 — Customer App (QR Self-Order)
cd apps/customer-web
npx vite --port 5173

# Terminal 3 — POS App (Kasir + Admin + Kitchen)
cd apps/pos-web
npx vite --port 5174
```

**URL setelah semua berjalan:**

| Service | URL |
|---|---|
| Backend API | http://localhost:5000/api |
| Health check | http://localhost:5000/health |
| Customer App | http://localhost:5173 |
| POS / Admin | http://localhost:5174 |
| Prisma Studio | `npx prisma studio` (dari apps/backend) |

---

## Alur Penggunaan (End-to-End)

### Jalur 1 — QR Self-Order (Customer)

1. Admin login ke POS → **Meja** → pilih meja → **Generate QR**
2. Download/tampilkan QR code di meja
3. Customer scan QR dengan HP → otomatis buka `http://localhost:5173/menu?token=xxx`
4. Customer pilih menu → keranjang → checkout → pilih metode bayar
5. Jika QRIS: Midtrans Snap muncul → customer bayar → webhook konfirmasi otomatis
6. Jika "Bayar di Kasir": kasir konfirmasi cash di POS
7. Order masuk ke antrian kasir & dapur secara real-time

### Jalur 2 — POS Manual (Kasir)

1. Kasir login → buka halaman **Kasir**
2. Klik **Order Baru** → pilih menu, meja, tipe order
3. Submit → order masuk ke antrian
4. Kasir proses pembayaran via modal Bayar

### Alur Dapur

1. Staff dapur login → halaman **Dapur** (Kitchen Display)
2. Order yang masuk tampil di kolom **Baru**
3. Klik **Mulai Masak** → pindah ke **Dimasak**
4. Klik **Tandai Siap** → pindah ke **Siap Saji** → kasir mendapat notifikasi

---

## Integrasi Midtrans

### Setup Sandbox

1. Daftar di [https://dashboard.sandbox.midtrans.com](https://dashboard.sandbox.midtrans.com)
2. Ambil **Server Key** dan **Client Key** dari Settings → Access Keys
3. Isi di `apps/backend/.env`:
   ```
   MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
   MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxx
   ```
4. Tambahkan Snap.js di `apps/pos-web/index.html` dan `apps/customer-web/index.html`:
   ```html
   <script src="https://app.sandbox.midtrans.com/snap/snap.js"
           data-client-key="SB-Mid-client-xxxx"></script>
   ```

### Webhook (lokal)

Gunakan [ngrok](https://ngrok.com) untuk expose backend ke internet agar Midtrans bisa kirim webhook:

```bash
ngrok http 5000
# salin URL ngrok → set di Midtrans dashboard: https://xxxx.ngrok.io/api/payments/webhook
```

---

## Konfigurasi Socket.io

Backend otomatis listen di port yang sama dengan HTTP (5000).
Frontend terhubung ke `http://localhost:5000`.

**Rooms yang digunakan:**

| Room | Subscriber |
|---|---|
| `room:kasir` | Halaman kasir (POS) |
| `room:kitchen` | Kitchen display |
| `room:table:{tableId}` | Customer app per meja |

---

## Variabel Environment Lengkap

### `apps/backend/.env`

```env
NODE_ENV=development
PORT=5000

DATABASE_URL="postgresql://postgres:PASSWORD@localhost:5432/ProjectKP?schema=public"

JWT_SECRET=ganti_dengan_string_random_panjang
JWT_EXPIRES_IN=24h

MIDTRANS_IS_PRODUCTION=false
MIDTRANS_SERVER_KEY=SB-Mid-server-XXXXXXXX
MIDTRANS_CLIENT_KEY=SB-Mid-client-XXXXXXXX

APP_URL=http://localhost:5000
CUSTOMER_APP_URL=http://localhost:5173
POS_APP_URL=http://localhost:5174

UPLOAD_MAX_SIZE_MB=5
```

---

## Perintah Berguna

```bash
# ── Backend ─────────────────────────────────────────────────

# Jalankan dev server
cd apps/backend && npx ts-node-dev --respawn --transpile-only src/server.ts

# Buat migration baru setelah edit schema
npx prisma migrate dev --name nama_migration

# Reset DB & seed ulang (HATI-HATI: hapus semua data)
npx prisma migrate reset

# Buka Prisma Studio (GUI database)
npx prisma studio

# ── Frontend ────────────────────────────────────────────────

# Build production
cd apps/customer-web && npx vite build
cd apps/pos-web     && npx vite build

# Preview build hasil
npx vite preview

# ── Testing ─────────────────────────────────────────────────
cd apps/backend && npm test
```

---

## Panduan Deployment Demo (Sidang KP)

### Backend → Railway / Render

1. Push repository ke GitHub
2. Buat project baru di [Railway](https://railway.app) atau [Render](https://render.com)
3. Set environment variables sesuai section di atas
4. Railway akan auto-detect Node.js dan jalankan `npm start`
5. Set `DATABASE_URL` ke PostgreSQL yang disediakan Railway/Render
6. Jalankan migration: tambahkan `prisma migrate deploy` ke start command

**Start command produksi:**
```
cd apps/backend && npx prisma migrate deploy && npm start
```

### Frontend → Vercel / Netlify

**customer-web:**
- Root: `apps/customer-web`
- Build command: `npm run build`
- Output: `dist`
- Environment: `VITE_API_URL=https://url-backend-railway.app`

**pos-web:**
- Root: `apps/pos-web`
- Build command: `npm run build`
- Output: `dist`
- Environment: `VITE_API_URL=https://url-backend-railway.app`

> Setelah deploy ke production, update `CUSTOMER_APP_URL` dan `POS_APP_URL` di backend `.env` dengan URL Vercel/Netlify yang baru.

---

## Struktur API

Base URL: `http://localhost:5000/api`

Semua response menggunakan format standar:

```json
{ "success": true, "data": { ... }, "message": "OK" }
```

### Endpoint Utama

| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| POST | `/auth/login` | — | Login, return JWT |
| GET | `/auth/me` | JWT | Profil user aktif |
| GET | `/tables` | JWT | List semua meja |
| POST | `/tables/:id/generate-qr` | admin/kasir | Generate QR session |
| GET | `/qr-sessions/validate/:token` | — | Validasi token QR |
| GET | `/menus` | — | List menu (query: `?available=true`) |
| POST | `/orders` | — | Buat pesanan baru |
| GET | `/orders/queue` | JWT | Antrian order aktif |
| PATCH | `/orders/:id/status` | JWT | Update status order |
| POST | `/payments/initiate` | — | Inisiasi pembayaran |
| POST | `/payments/webhook` | — | Webhook Midtrans |
| POST | `/payments/cash-confirm` | kasir | Konfirmasi bayar tunai |
| GET | `/reports/sales` | admin | Laporan penjualan |
| GET | `/settings` | — | Baca pengaturan app |
| PUT | `/settings` | admin | Update pengaturan |

Dokumentasi lengkap tersedia di `docs/api-contract.md`. Postman collection dapat diimpor dari `docs/postman-collection.json`.

---

## Role & Akses

| Role | Akses |
|---|---|
| **admin** | Full akses: semua halaman + CRUD menu/meja/user + laporan |
| **kasir** | POS, antrian order, konfirmasi pembayaran, kelola meja |
| **dapur** | Kitchen display saja (konfirmasi masak & siap saji) |

---

## Catatan Akademis (KP)

### Alasan Pemilihan Teknologi

- **Express.js** (bukan NestJS): lebih mudah dijelaskan ke dosen, struktur transparan, cocok untuk skala KP
- **Prisma ORM**: migrasi berbasis schema deklaratif, type-safe, mudah di-review
- **Zustand** (bukan Redux): state management minimal tanpa boilerplate, cukup untuk scope ini
- **Socket.io**: abstraksi WebSocket yang robust, fallback ke long-polling otomatis
- **Midtrans Snap**: hosted payment UI yang paling umum di ekosistem Indonesia

### Pattern yang Diterapkan

- **Controller → Service → Repository**: separation of concerns per layer
- **JWT Stateless Auth**: scalable, tidak butuh session storage
- **Snapshot Harga**: `order_items` menyimpan `menu_price` saat order dibuat agar history tidak berubah jika harga diupdate
- **QR Session Rotation**: setiap sesi punya token UUID unik, di-rotate setelah transaksi selesai untuk keamanan

---

*Dibuat untuk keperluan Kerja Praktik — Jurusan Sistem Informasi*
