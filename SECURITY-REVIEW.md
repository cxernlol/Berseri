# Security Review

Tanggal review: 2026-12-30

Review ini berfokus pada bug yang dapat dieksploitasi dan risiko cybersecurity dengan confidence tinggi. Temuan berikut telah diperbaiki.

## Ringkasan

| # | Severity | Temuan | Confidence | Status |
|---|----------|--------|------------|--------|
| 1 | Medium | Checkout email dapat mengarahkan invoice ke alamat yang tidak sah | 9/10 | Fixed |
| 2 | Medium | Admin payment status langsung mengubah database tanpa state-machine RPC | 9/10 | Fixed |
| 3 | Medium | Admin dapat mengonfirmasi pesanan online yang belum dibayar | 9/10 | Fixed |

## 1. Checkout email dapat mengarahkan invoice ke alamat yang tidak sah

### Dampak

Checkout menerima email dari form dan menyimpannya sebagai `customer_email_snapshot`. Untuk pengguna login, email form dapat menggantikan email Auth yang sudah terverifikasi. Saat pembayaran menjadi `paid`, invoice queue dapat menggunakan snapshot tersebut sebagai recipient. Penyerang dapat mengirim invoice berisi nama pelanggan, nomor pesanan, produk, jumlah, total, metode pembayaran, dan tanggal pesanan ke alamat pilihan penyerang.

### Perbaikan

- `app/api/orders/route.ts` sekarang memakai `user?.email ?? email`.
- Untuk authenticated user, email Auth selalu diprioritaskan dan email form diabaikan.
- `supabase/migrations/20270101000200_security_payment_state.sql` mengubah `queue_paid_invoice()` agar:
  - hanya mengirim invoice untuk pesanan dengan `user_id`;
  - mengambil email recipient dari `auth.users` berdasarkan `user_id`;
  - mengabaikan `customer_email_snapshot` untuk pemilihan recipient;
  - tidak membuat invoice queue untuk guest.
- Pending invoice queue untuk guest dihapus oleh migration.

Guest checkout tetap menyimpan email form untuk kebutuhan customer snapshot/admin, tetapi tidak lagi dipakai sebagai recipient invoice karena belum ada email verification flow. Untuk mengaktifkan invoice guest di masa depan, tambahkan email verification/consent flow terlebih dahulu.

## 2. Admin payment status bypass state-machine

### Dampak

Admin manual payment status sebelumnya melakukan direct update ke `orders.payment_status`. Direct update melewati locking, valid transition, dan konfirmasi pending order yang dilakukan RPC Midtrans. Ini dapat menghasilkan paid/unpaid tidak konsisten, fulfillment salah, dan reporting/revenue tidak akurat.

### Perbaikan

- `app/admin/actions.ts` sekarang memanggil RPC `admin_update_payment_status`.
- Migration membuat RPC `admin_update_payment_status` dengan locking `FOR UPDATE`.
- RPC membatasi transition:
  - `unpaid`/`failed` -> `paid` diperbolehkan;
  - `paid` -> `pending_confirmation` dapat ditandai `unpaid`;
  - `paid` -> `confirmed`, `preparing`, `completed`, atau `cancelled` ditolak;
  - `refunded` tidak dapat ditandai `unpaid`;
  - pesanan cancelled tidak dapat ditandai paid melalui manual override.
- Saat paid dari pending confirmation, RPC memanggil `admin_update_order_status(..., 'confirmed')`.

Manual override tetap membutuhkan akses admin/service-role. Untuk audit yang lebih kuat, tambah audit reason dan audit log pada perubahan payment status manual.

## 3. Admin dapat mengonfirmasi pesanan online yang belum dibayar

### Dampak

`admin_update_order_status` sebelumnya mengizinkan `pending_confirmation` -> `confirmed` tanpa memeriksa `payment_status`. Admin dapat mengonfirmasi pesanan online unpaid, sehingga stok dapat dikurangi dan pesanan diproses tanpa pembayaran.

### Perbaikan

- Migration mengubah `admin_update_order_status`.
- Saat status berubah dari `pending_confirmation` menjadi `confirmed`, metode selain COD wajib memiliki `payment_status = 'paid'`.
- COD tetap dikecualikan untuk kompatibilitas pesanan lama. COD tidak lagi tersedia pada checkout saat ini.
- Kartu kredit tidak lagi tersedia pada checkout saat ini. Pesanan lama kartu kredit tetap wajib paid ketika dikonfirmasi karena pengecualian hanya untuk COD.

## Validasi

- TypeScript `npx tsc --noEmit`: passed.
- ESLint untuk file security fix: passed.
- Migration `20270101000200_security_payment_state.sql` dijalankan di Supabase: `Success. No rows returned`.

## Risiko tersisa

- Guest checkout tidak lagi menerima invoice email sampai email verification/consent flow ditambahkan.
- Pending invoice guest yang sudah ada di queue dihapus oleh migration. Invoice guest yang sudah dikirim sebelumnya tidak dapat ditarik kembali.
- Manual payment override belum memiliki audit reason/audit log.
