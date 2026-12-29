# Kembang Berseri

Kembang Berseri adalah toko buket bunga berbasis web. Pelanggan dapat mencari buket, membuat pesanan, dan melihat riwayat pembelian. Admin mengelola produk, stok, pesanan, dan laporan penjualan melalui dashboard.

[Website](https://www.kembangberseri.my.id/) · [Repository](https://github.com/cxernlol/Berseri)

## Fitur

- **Katalog** — pencarian, filter kategori dan harga, serta halaman detail produk.
- **Pemesanan** — keranjang, checkout, pembayaran melalui Midtrans, dan riwayat pesanan.
- **Akun** — registrasi, login, pemulihan kata sandi, dan pengaturan profil melalui Supabase Auth.
- **Dashboard admin** — pengelolaan produk dan stok, pesanan, pelanggan, serta laporan dengan ekspor CSV.
- **Email** — invoice pembayaran melalui Resend.

## Teknologi

Aplikasi menggunakan Next.js 16, React, TypeScript, dan Tailwind CSS. Supabase menyediakan database, Auth, dan Storage. Midtrans menangani pembayaran, Resend mengirim email, dan Vercel menjalankan aplikasi. Bun digunakan untuk instalasi dan pengujian di CI.

## Menjalankan secara lokal

Pasang [Bun](https://bun.sh/), lalu jalankan perintah berikut.

```bash
git clone https://github.com/cxernlol/Berseri.git
cd Berseri
bun install
```

Buat `.env.local` di root proyek. Isi variabel sesuai layanan yang digunakan.

| Variabel | Kegunaan |
| --- | --- |
| `NEXT_PUBLIC_SANDBOX_SUPABASE_URL` | URL proyek Supabase untuk klien |
| `NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY` | Publishable key Supabase |
| `SANDBOX_SUPABASE_URL` | URL Supabase untuk operasi server |
| `SANDBOX_SUPABASE_SECRET_KEY` | Secret key Supabase untuk operasi admin di server |
| `MIDTRANS_SERVER_KEY` | Server key Midtrans |
| `MIDTRANS_IS_PRODUCTION` | Gunakan `false` untuk sandbox |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Client key Midtrans |
| `NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION` | Gunakan `false` untuk sandbox |
| `RESEND_API_KEY` | API key Resend untuk invoice |
| `RESEND_FROM_EMAIL` | Alamat pengirim dari domain yang sudah diverifikasi di Resend |
| `CRON_SECRET` | Secret acak untuk endpoint cron |

Jangan commit `.env.local` atau membagikan secret key. Variabel berawalan `NEXT_PUBLIC_` dapat diakses dari browser.

```bash
bun dev
```

Buka [localhost:3000](http://localhost:3000).

## Supabase

1. Buat proyek Supabase dan masukkan URL serta key ke `.env.local`.
2. Untuk database baru, jalankan file di [supabase/migrations](supabase/migrations) sesuai urutan nama file di SQL Editor. Untuk database yang sudah berjalan, jalankan migrasi yang belum diterapkan setelah memeriksa riwayat migrasi dan membuat cadangan.
3. Aktifkan metode login yang diperlukan di Authentication. Atur Site URL dan Redirect URLs untuk lingkungan lokal dan domain deployment.
4. Untuk pemulihan kata sandi, gunakan [template recovery](supabase/templates/recovery.html) pada **Authentication → Email Templates → Reset Password**. Izinkan URL callback `/auth/reset-password/callback` dan `/auth/callback` pada setiap domain yang digunakan. Atur SMTP Supabase Auth jika memakai Resend untuk email autentikasi.

Akses admin bergantung pada data `admin_users`. Kelola akun dan peran melalui konfigurasi admin yang tersedia di proyek. Produk dan stok tersimpan di Supabase dan dapat dikelola dari dashboard.

## Pembayaran dan invoice

Gunakan key sandbox Midtrans untuk pengujian. Aplikasi meminta status pembayaran dan menerima notifikasi melalui `/api/midtrans/webhook`. Invoice dikirim ke email checkout, atau email akun jika email checkout kosong, setelah pembayaran tercatat berhasil.

Di Vercel, tambahkan variabel lingkungan yang sama untuk environment yang sesuai, lalu deploy ulang. Konfigurasi cron untuk rekonsiliasi pembayaran dan pengiriman ulang invoice tersedia di [vercel.json](vercel.json).

## Perintah pengembangan

```bash
bun run lint
bun test
bun run build
bun start
```

`bun start` menjalankan hasil build produksi secara lokal. [GitHub Actions](.github/workflows/ci.yml) menjalankan lint, tes, dan build untuk pull request ke `main` serta push ke `main`.

## Lisensi

[MIT](LICENSE)
