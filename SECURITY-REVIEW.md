# Security Review

Tanggal review: 2026-12-31

Review ini mencatat bug yang dapat dieksploitasi serta kontrol keamanan pada alur checkout, pembayaran, cron, dan ekspor admin.

## Ringkasan

| # | Severity | Temuan / Kontrol | Confidence | Status |
|---|----------|------------------|------------|--------|
| 1 | Medium | Email form checkout dapat mengarahkan invoice ke alamat lain | 9/10 | Fixed |
| 2 | Medium | Perubahan `payment_status` admin melewati state-machine RPC | 9/10 | Fixed |
| 3 | Medium | Admin dapat mengonfirmasi pesanan online yang belum dibayar | 9/10 | Fixed |
| 4 | Hardening | Kontrol akses endpoint Midtrans, cron, dan ekspor Excel | — | Verified |

## 1. Email checkout dan tujuan invoice

### Dampak
Form checkout menyimpan email ke `customer_email_snapshot`. Pada pengguna yang sudah login, email dari form sebelumnya bisa berbeda dari email akun Auth yang terverifikasi, sehingga invoice berisiko terkirim ke alamat lain dengan detail pesanan (nama, nomor pesanan, produk, jumlah, total, metode bayar, dan tanggal).

### Perbaikan
- `app/api/orders/route.ts` kini memakai `user?.email ?? email`, sehingga pengguna login selalu memakai email Auth dan mengabaikan email form.
- `supabase/migrations/20270101000200_security_payment_state.sql` memperbarui `queue_paid_invoice()` agar hanya mengantrekan invoice untuk pesanan dengan `user_id`, mengambil alamat tujuan dari `auth.users`, dan mengabaikan `customer_email_snapshot`.
- Antrean invoice guest yang masih pending dihapus oleh migration.

Guest checkout tetap menyimpan email form untuk catatan admin, tetapi belum menerima invoice email sampai ada alur verifikasi email guest.

## 2. State-machine perubahan payment status admin

### Dampak
Update manual `payment_status` dari admin sebelumnya menulis langsung ke tabel `orders` tanpa row lock, validasi transisi, maupun konfirmasi pesanan pending yang biasa dijalankan oleh RPC Midtrans.

### Perbaikan
- `app/admin/actions.ts` kini memanggil RPC `admin_update_payment_status` yang mengunci baris pesanan dengan `FOR UPDATE`, serta mencatat `admin_email`, `previous_status`, `next_status`, dan `reason` (3–300 karakter) ke tabel `payment_status_audit_logs` (`supabase/migrations/20270101001400_payment_audit_log.sql`).
- Transisi yang diizinkan dibatasi:
  - `unpaid` atau `failed` boleh diubah menjadi `paid`.
  - `paid` hanya boleh dikembalikan ke `unpaid` saat status pesanan masih `pending_confirmation` (ditolak untuk `confirmed`, `preparing`, `completed`, dan `cancelled`); `failed` juga dapat dikembalikan ke `unpaid`.
  - `refunded` tidak dapat diubah ke `unpaid`, dan pesanan `cancelled` tidak dapat ditandai `paid` lewat override manual.
- Saat pesanan `pending_confirmation` ditandai `paid`, RPC otomatis memanggil `admin_update_order_status(..., 'confirmed')`.

## 3. Konfirmasi pesanan online yang belum dibayar

### Dampak
`admin_update_order_status` sebelumnya mengizinkan transisi `pending_confirmation` -> `confirmed` tanpa memeriksa `payment_status`, sehingga stok bisa berkurang untuk pesanan online yang belum dibayar.

### Perbaikan
- Migration memperbarui `admin_update_order_status` agar pesanan selain `cod` wajib berstatus `payment_status = 'paid'` sebelum bisa dikonfirmasi.
- Pengecualian `cod` dipertahankan untuk kompatibilitas pesanan lama; metode `cod` dan `kartu_kredit` sendiri sudah tidak tersedia di checkout saat ini.

## 4. Kontrol akses API Midtrans, cron, dan ekspor admin

- `app/api/midtrans/charge/route.ts` dan `app/api/midtrans/status/route.ts` mewajibkan pasangan `orderNumber` dan UUID pesanan (`orderId` / header `x-order-token`, divalidasi lewat `isOrderToken`) agar nomor pesanan tidak mudah ditebak.
- `app/api/midtrans/webhook/route.ts` memverifikasi `signature_key` SHA-512 dengan `MIDTRANS_SERVER_KEY` sebelum memanggil `admin_apply_midtrans_payment_status`.
- `app/api/cron/invoice-emails/route.ts` dan `app/api/cron/payment-reconciliation/route.ts` mewajibkan `Authorization: Bearer <CRON_SECRET>`.
- `app/api/admin/sales-export/route.ts` memeriksa sesi admin lewat `getAdminDb()`, membatasi ekspor maksimal 50.000 baris (`413`), menyaring karakter kontrol XML, dan menandai response `Cache-Control: private, no-store`.

## Validasi

- `bunx tsc --noEmit`: lulus.
- ESLint pada file yang berubah: lulus; lint menyeluruh belum diverifikasi.
- `bun run build`: lulus.
- Migration `20270101000200_security_payment_state.sql` dan `20270101001400_payment_audit_log.sql` sudah dijalankan di Supabase.

## Risiko tersisa

- Guest checkout belum menerima invoice email selama belum ada verifikasi email guest; antrean pending guest sebelumnya sudah dihapus dan email yang terlanjur terkirim tidak dapat ditarik kembali.
