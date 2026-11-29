# Warkop Rebahan (Next.js + Vercel)

Aplikasi pemesanan menu **Warkop Rebahan** yang telah dimigrasi dari PHP/MySQL ke **Next.js (App Router) + TypeScript + Tailwind CSS** agar siap di-deploy ke **Vercel**.

## Fitur
- **Katalog & Kategori Menu (`/`)**: Filter kategori (`Minuman`, `Makanan Berat`, `Mie Instan`), status stok, dan tambah ke keranjang.
- **Autentikasi (`/login`, `/register`)**: Login & registrasi dengan hashing `bcryptjs` dan signed HTTP-only session cookie.
- **Keranjang & Checkout (`/cart`, `/checkout`)**: Ubah jumlah, hapus item, catatan pesanan, metode pembayaran (`E-Wallet`, `Bank Transfer`, `COD`), serta nomor antrean.
- **Dashboard Pelanggan (`/dashboard`, `/profile`)**: Edit profil, ganti password, dan riwayat pesanan.
- **Dashboard Admin (`/admin`, `/admin/orders`)**: Tambah/ubah/hapus produk, kelola status pesanan, dan analitik pesanan bulanan.

## Jalankan Lokal
```bash
npm install
npm run dev
```

## Database (Opsional untuk Produksi)
- Secara default aplikasi berjalan **zero-config** di Vercel maupun lokal menggunakan seeded data dari `database/ecommerce.sql` + cookie terenkripsi.
- Untuk menghubungkan ke **MySQL** cloud/lokal, salin `.env.example` ke `.env.local` dan isi `MYSQL_URL` (atau `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`), lalu import `database/ecommerce.sql`.

- lalallalalalalallala
