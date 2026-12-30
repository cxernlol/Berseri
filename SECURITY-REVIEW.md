# Security Review

Tanggal review: 2026-12-31

Ringkasan temuan keamanan dan kontrol akses pada alur checkout, pembayaran, cron, dan ekspor admin.

| # | Severity | Temuan / Kontrol | Status |
|---|----------|------------------|--------|
| 1 | Medium | Email form checkout mengarahkan invoice ke alamat lain | Fixed |
| 2 | Medium | Perubahan `payment_status` admin melewati state-machine RPC | Fixed |
| 3 | Medium | Admin dapat mengonfirmasi pesanan online yang belum dibayar | Fixed |
| 4 | Hardening | Kontrol akses endpoint Midtrans, cron, dan ekspor Excel | Verified |

## 1. Email checkout dan tujuan invoice

- `app/api/orders/route.ts` memakai `user?.email ?? email`, sehingga pengguna login selalu memakai email akun Auth yang terverifikasi dan mengabaikan email dari form.
- `supabase/migrations/20270101000200_security_payment_state.sql` memperbarui `queue_paid_invoice()` agar hanya mengantrekan invoice untuk pesanan dengan `user_id`, mengambil alamat tujuan dari `auth.users`, dan menghapus antrean pending milik guest.
- Guest checkout tetap menyimpan email form untuk catatan admin, tetapi belum menerima invoice email sampai ada alur verifikasi email guest.

## 2. State-machine dan audit log payment status admin

- `app/admin/actions.ts` memanggil RPC `admin_update_payment_status` (dengan row lock `FOR UPDATE`), bukan update langsung ke tabel `orders`.
- Transisi dibatasi: `unpaid`/`failed` boleh menjadi `paid`, `paid` hanya boleh kembali ke `unpaid` saat status pesanan masih `pending_confirmation`, `refunded` tidak bisa diubah ke `unpaid`, dan pesanan `cancelled` ditolak.
- `supabase/migrations/20270101001400_payment_audit_log.sql` mewajibkan `admin_email` dan `reason` (3–300 karakter) serta mencatat setiap override ke tabel `payment_status_audit_logs`.

## 3. Konfirmasi pesanan online

- `admin_update_order_status` mewajibkan `payment_status = 'paid'` sebelum pesanan non-`cod` bisa berpindah dari `pending_confirmation` ke `confirmed`.

## 4. Kontrol akses endpoint

- `/api/midtrans/charge` dan `/api/midtrans/status` memvalidasi pasangan `orderNumber` dan UUID pesanan (`orderId` / `x-order-token`).
- `/api/midtrans/webhook` memverifikasi `signature_key` SHA-512 dengan `MIDTRANS_SERVER_KEY` sebelum memanggil `admin_apply_midtrans_payment_status`.
- `/api/cron/invoice-emails` dan `/api/cron/payment-reconciliation` mewajibkan `Authorization: Bearer <CRON_SECRET>`.
- `/api/admin/sales-export` memeriksa sesi admin lewat `getAdminDb()`, membatasi ekspor maksimal 50.000 baris (`413`), menyaring karakter kontrol XML, dan memakai `Cache-Control: private, no-store`.

## Validasi

- `bunx tsc --noEmit`, `bun run lint`, dan `bun run build`: lulus.
- Migration `20270101000200_security_payment_state.sql` dan `20270101001400_payment_audit_log.sql` sudah dijalankan di Supabase.
