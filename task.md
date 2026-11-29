# Task & Deployment Notes - Warkop Rebahan (Next.js + Vercel)

## Status
- [x] Clone repository `https://github.com/lllinggaa/Warkop-Rebahan.git` ke `C:\Users\Administrator\Documents\warkop-rebahan`
- [x] Migrasi penuh proyek PHP ke **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4** agar bisa langsung di-deploy ke **Vercel**
- [x] Pindahkan seluruh aset gambar (`kategori/`, `product_images/`, `profile_picture/`, `uploads/`, `favicon.png`) ke [public/](file:///C:/Users/Administrator/Documents/warkop-rebahan/public) dan simpan dump SQL di [database/ecommerce.sql](file:///C:/Users/Administrator/Documents/warkop-rebahan/database/ecommerce.sql)
- [x] Implementasikan dual-mode backend di [src/lib/db.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/lib/db.ts) & [src/lib/auth.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/lib/auth.ts) (auto-pakai MySQL jika `MYSQL_URL` / `DATABASE_URL` / `MYSQL_HOST` diisi, atau jalan zero-config di Vercel dengan seeded data + signed HTTP-only cookie)
- [x] Terapkan pedoman `/ui-ux-pro-max` sambil mempertahankan layout asli & palet hitam + hijau (`#22c55e`)
- [x] Verifikasi `tsc --noEmit`, `npm run build`, serta uji end-to-end browser (Home, Filter Kategori, Register, Login, Cart, Checkout, Dashboard, Logout) di `http://localhost:8000`
- [x] Commit dan push perubahan ke GitHub (`origin`)

## Arsitektur & Panduan untuk Tim / Backend

### Struktur Folder Utama
- **Halaman App Router**:
  - `/` ([src/app/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/page.tsx)) — Katalog & filter kategori
  - `/login` ([src/app/login/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/login/page.tsx)) & `/register` ([src/app/register/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/register/page.tsx))
  - `/cart` ([src/app/cart/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/cart/page.tsx)) & `/checkout` ([src/app/checkout/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/checkout/page.tsx))
  - `/dashboard` ([src/app/dashboard/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/dashboard/page.tsx)) & `/profile` ([src/app/profile/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/profile/page.tsx))
  - `/admin` ([src/app/admin/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/admin/page.tsx)) & `/admin/orders` ([src/app/admin/orders/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/admin/orders/page.tsx))
  - `/about` ([src/app/about/page.tsx](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/app/about/page.tsx))
  - Redirect otomatis dari URL `.php` lama dikonfigurasi di [next.config.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/next.config.ts).
- **API Routes (`src/app/api/`)**:
  - `POST /api/auth/login`, `POST /api/auth/register`, `GET|POST /api/auth/logout`
  - `GET|POST|PATCH|DELETE /api/cart`
  - `POST /api/checkout`
  - `PATCH|DELETE /api/profile`
  - `POST|PATCH|DELETE /api/admin/products`
  - `PATCH|DELETE /api/admin/orders`

### Koneksi Database untuk Backend / Vercel
- **Mode Zero-Config (Default Vercel)**: Jika env database tidak diisi, backend otomatis menggunakan seeded data dari [src/lib/seed-data.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/lib/seed-data.ts) + signed HTTP-only cookie (`warkop_session` & `warkop_cart`) agar langsung jalan setelah deploy ke Vercel.
- **Mode MySQL Cloud / Lokal**: Isi env di `.env.local` atau Vercel Environment Variables (lihat [.env.example](file:///C:/Users/Administrator/Documents/warkop-rebahan/.env.example)):
  - `MYSQL_URL=mysql://user:pass@host:3306/ecommerce` (atau `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`)
  - `AUTH_SECRET=<random-secret>`
  - Pastikan tabel di MySQL sudah di-import dari [database/ecommerce.sql](file:///C:/Users/Administrator/Documents/warkop-rebahan/database/ecommerce.sql).
- **Catatan Upload Gambar di Vercel**: Karena filesystem Vercel read-only, upload gambar pada environment `VERCEL` otomatis disimpan sebagai base64 data URL (maks 2MB) di [src/lib/upload.ts](file:///C:/Users/Administrator/Documents/warkop-rebahan/src/lib/upload.ts). Untuk skala produksi besar, tim backend dapat mengganti helper tersebut ke Vercel Blob / S3 / Cloudinary.
