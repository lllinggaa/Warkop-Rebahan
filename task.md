# Task & Deployment Notes - Warkop Rebahan (Next.js + Vercel)

## Status
- [x] Clone repository `https://github.com/lllinggaa/Warkop-Rebahan.git` ke `C:\Users\Administrator\Documents\warkop-rebahan`
- [x] Migrasi penuh proyek PHP ke **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4** agar bisa langsung di-deploy ke **Vercel**
- [x] Pindahkan seluruh aset gambar (`kategori/`, `product_images/`, `profile_picture/`, `uploads/`, `favicon.png`) ke [public/](file:///C:/Users/Administrator/Documents/warkop-rebahan/public) dan simpan dump SQL di [database/ecommerce.sql](file:///C:/Users/Administrator/Documents/warkop-rebahan/database/ecommerce.sql)
- [x] Perbaiki bug **Register/Login gagal**, **Checkout "Order tidak ditemukan"**, dan **Admin Orders tidak menampilkan order baru** di Vercel serverless:
  - Dukungan penuh 4 mode penyimpanan di [src/lib/db.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/lib/db.ts):
    1. **Neon Postgres** (`DATABASE_URL` / `POSTGRES_URL`) — otomatis membuat semua tabel & seed data awal (`ensurePostgresSchema()`) pada request pertama tanpa perlu menjalankan script manual
    2. **MySQL** (`MYSQL_URL` / `MYSQL_HOST` / `DATABASE_URL`) — dilengkapi `ensureMySqlSchema()` otomatis (`CREATE TABLE IF NOT EXISTS` + seed awal bila kosong) & dukungan SSL cloud
    3. **Upstash Redis / Vercel KV REST** (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` atau `KV_REST_API_URL` + `KV_REST_API_TOKEN`) — sinkron lintas perangkat tanpa impor SQL manual
    4. **Signed Cookie Fallback (`warkop_users`, `warkop_orders`, `warkop_cart`, `warkop_session`)** — memastikan register, login, checkout, dashboard, dan uji coba admin di satu browser tetap persisten meski tanpa DB eksternal
  - Pesan error login lebih jelas jika role salah (`Customer / User` vs `Store Administrator`), serta banner status mode database di `/admin` & `/admin/orders`
- [x] Verifikasi `tsc --noEmit`, `npm run build`, serta uji end-to-end API & SSR (`register` -> `login` -> `cart` -> `checkout` -> `dashboard` -> `admin/orders`)
- [x] Commit dan push perubahan ke GitHub (`origin`)
- [x] Terapkan sistem **QRIS Dinamis EMVCo + Auto-Verifikasi Mutasi GoPay Merchant / GoBiz** (diporting dari `hariq21/web-kasir`):
  - Generator QRIS Dinamis (`src/lib/qris.ts`) dengan TLV parser, CRC16-CCITT, dan decode foto QRIS statis via `jsQR` + render QR code via `qrcode`
  - Integrasi GoPay Merchant / GoBiz (`src/lib/gopay.ts`, `src/lib/gopay-server.ts`) dengan deduplikasi `merchant_tx_id`, matching nominal & waktu order (`SETTLEMENT`/`CAPTURE`), serta kompatibel Vercel serverless (tanpa filesystem write permanen di `process.cwd()` dan tanpa `setInterval` latar belakang)
  - Halaman Admin `/admin/qris` ([src/app/admin/qris/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/admin/qris/page.tsx)) untuk upload foto/string QRIS statis, pengaturan GoBiz Email/Password atau Bearer Token & Merchant ID, test koneksi, dan live QR preview
  - Checkout QRIS Dinamis di `/checkout` ([src/components/QrisCheckoutClient.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/components/QrisCheckoutClient.tsx), [src/components/QrisDisplay.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/components/QrisDisplay.tsx)) dengan hitung mundur 5 menit, polling otomatis `POST /api/qris/verify`, tombol batal (restore stok), dan animasi `canvas-confetti` saat `Paid`
  - **Kode Unik 1–100 + Nominal Terkunci EMVCo**: Checkout QRIS otomatis menambahkan `unique_code` acak (`1..100`, bebas tabrakan antar order `Menunggu QRIS` aktif) sehingga `order.total = subtotal + unique_code` dan terkunci langsung di QR (`tag 54` + `tag 01=12` + `CRC16`); opsi `Bank Transfer` dan `E-Wallet` di `/cart` dihapus (hanya **QRIS Dinamis** & **Cash**)
- [x] Mode Tanpa Register + Guest Checkout + Default Admin (`admin@gmail.com` / `admin111`):
  - Register dinonaktifkan (`/register` redirect ke `/`, `POST /api/auth/register` return `403`), tombol `Join`, `Create Account`, dan `Guest View` di `/login` dihapus
  - Pembeli dapat langsung **Add to Cart -> `/cart` -> Checkout QRIS -> `/dashboard`** tanpa membuat akun (`warkop_guest` signed cookie di [src/lib/auth.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/lib/auth.ts))
  - Akun Admin default otomatis tersedia di semua mode penyimpanan (`admin@gmail.com` / `admin111`)
- [x] Perbaikan Layout Admin (`ui-ux-pro-max` Dark Mode OLED) + Setting Harga Inventory + Login Tanpa Dropdown Role:
  - Dropdown `Login As` di `/login` dihapus; `POST /api/auth/login` otomatis mendeteksi role akun (`admin` -> `/admin`, akun user biasa tetap bisa login ke `/dashboard` tanpa pilih role)
  - Form Tambah Menu & kartu **Inventory & Setting Harga** di [src/components/AdminDashboardClient.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/components/AdminDashboardClient.tsx) menggunakan layout full-width simetris (tanpa sidebar kiri sticky yang desinkron), grid 3 kolom, form Tambah Menu collapsible, input **Harga (Rp)** penuh (minimal Rp 50, kelipatan Rp 50, otomatis dikonversi `/ 1000`), filter kategori, pencarian menu, 4 kartu KPI, serta logo navbar bersih tanpa suffix `Admin`

## Penting untuk Vercel Production (Multi-Device: Pembeli di HP -> Admin di Laptop)
Agar pesanan yang dibuat pembeli dari perangkat lain langsung muncul di `/admin` dan `/admin/orders`, pasang salah satu database berikut di **Vercel → Project Settings → Environment Variables** (lalu Redeploy):
- **Opsi Termudah (1-Klik di Vercel):** Vercel Dashboard → **Storage** → **Create Database** → **Upstash Redis** (otomatis mengisi `KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL`).
- **Opsi MySQL Cloud (TiDB Cloud / Aiven / Railway):** isi `MYSQL_URL=mysql://user:pass@host:port/db` dan `MYSQL_SSL=true` (tabel dibuat & di-seed otomatis oleh [src/lib/db.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/lib/db.ts), atau bisa impor manual dari [database/ecommerce.sql](file:///C:/Users/Administrator/Documents/warkop-rebahan/database/ecommerce.sql)).

## Arsitektur & Panduan untuk Tim / Backend
- **Halaman App Router**:
  - `/` ([src/app/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/page.tsx)) — Katalog & filter kategori
  - `/login` ([src/app/login/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/login/page.tsx)) & `/register` ([src/app/register/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/register/page.tsx))
  - `/cart` ([src/app/cart/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/cart/page.tsx)) & `/checkout` ([src/app/checkout/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/checkout/page.tsx))
  - `/dashboard` ([src/app/dashboard/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/dashboard/page.tsx)) & `/profile` ([src/app/profile/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/profile/page.tsx))
  - `/admin` ([src/app/admin/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/admin/page.tsx)), `/admin/orders` ([src/app/admin/orders/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/admin/orders/page.tsx)), & `/admin/qris` ([src/app/admin/qris/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/admin/qris/page.tsx))
- **API Routes (`src/app/api/`)**:
  - `POST /api/auth/login`, `POST /api/auth/register`, `GET|POST /api/auth/logout`
  - `GET|POST|PATCH|DELETE /api/cart`
  - `POST /api/checkout`
  - `POST /api/qris/verify` (cek mutasi GoBiz / batalkan order QRIS & pulihkan stok)
  - `PATCH|DELETE /api/profile`
  - `POST|PATCH|DELETE /api/admin/products`
  - `PATCH|DELETE /api/admin/orders`
  - `GET|PUT /api/admin/settings` (pengaturan QRIS statis & GoPay Merchant)
  - `POST /api/gopay/test` & `POST /api/gopay/disconnect`
