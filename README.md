# Kembang Berseri

Toko buket bunga berbasis web dengan Next.js 16, Supabase, Midtrans Core API, Resend, dan Vercel.

[Website](https://www.kembangberseri.my.id/) · [Repository](https://github.com/cxernlol/Berseri)

## Fitur

- **Katalog:** pencarian server-side, filter kategori dan harga, serta detail produk.
- **Pemesanan:** keranjang, checkout, pembayaran Midtrans (Transfer Bank VA & QRIS), dan riwayat pesanan.
- **Akun:** login, daftar, pemulihan kata sandi, dan pengaturan profil via Supabase Auth.
- **Dashboard admin:** pengelolaan produk dan stok, pesanan, pelanggan, konten beranda (hero slider) dan galeri Tentang Kami, serta laporan penjualan dengan ekspor Excel (`.xlsx`).
- **Email:** invoice pembayaran otomatis via Resend untuk pengguna yang login.

## Menjalankan secara lokal

```bash
git clone https://github.com/cxernlol/Berseri.git
cd Berseri
bun install
```

Buat `.env.local` di root proyek:

| Variabel | Kegunaan |
| --- | --- |
| `NEXT_PUBLIC_SANDBOX_SUPABASE_URL` | URL proyek Supabase (klien) |
| `NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY` | Publishable key Supabase |
| `SANDBOX_SUPABASE_URL` | URL Supabase (server) |
| `SANDBOX_SUPABASE_SECRET_KEY` | Secret key Supabase (server/admin) |
| `MIDTRANS_SERVER_KEY` | Server key Midtrans |
| `MIDTRANS_IS_PRODUCTION` | `false` untuk sandbox |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Client key Midtrans |
| `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION` | `false` untuk sandbox |
| `RESEND_API_KEY` | API key Resend untuk invoice |
| `RESEND_FROM_EMAIL` | Alamat pengirim domain terverifikasi (mis. `Kembang Berseri <invoice@kembangberseri.my.id>`) |
| `CRON_SECRET` | Secret acak untuk `/api/cron/*` |
| `NEXT_PUBLIC_ALLOW_INDEXING` | `true` hanya saat siap diluncurkan & diindeks Google; kosong/`false` = seluruh situs `noindex` dan `robots.txt` memblokir crawler |

Jalankan dev server:

```bash
bun dev
```

Buka [localhost:3000](http://localhost:3000).

## Setup Supabase & Layanan

1. **Database:** jalankan seluruh file di [supabase/migrations](supabase/migrations) sesuai urutan nama file di SQL Editor.
2. **Auth:** aktifkan Email/Password dan Google OAuth di Supabase Auth, set Site URL ke `https://kembangberseri.my.id`, lalu izinkan callback `/auth/callback` dan `/auth/reset-password/callback` untuk setiap domain (lokal, Vercel, dan domain produksi).
3. **Admin:** buat akun di **Authentication → Users** dengan email terverifikasi, lalu tambahkan emailnya ke tabel `public.admin_users`.
4. **Midtrans & Cron:** arahkan webhook Midtrans ke `/api/midtrans/webhook`. Jadwal cron rekonsiliasi pembayaran dan pengiriman ulang invoice diatur di [vercel.json](vercel.json).
5. **Vercel:** masukkan semua environment variable di atas pada project settings lalu deploy ulang.

## Perintah pengembangan

```bash
bunx tsc --noEmit
bun run lint
bun run build
bun start
```

[GitHub Actions](.github/workflows/ci.yml) menjalankan `bun run lint` dan `bun run build` pada setiap push dan pull request ke `main`.

## Lisensi

[MIT](LICENSE)
