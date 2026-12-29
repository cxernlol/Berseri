# Template email Supabase Auth

Di Supabase Dashboard, buka **Authentication → Email Templates**.

| Template | Bagian Supabase | Subject yang disarankan |
| --- | --- | --- |
| [recovery.html](recovery.html) | Reset Password | Atur ulang kata sandi Kembang Berseri |
| [confirmation.html](confirmation.html) | Confirm signup | Verifikasi email Kembang Berseri |

Salin seluruh isi file ke editor HTML template yang sesuai, lalu simpan. Perubahan file di repository tidak otomatis memperbarui template di Supabase.

Pastikan Site URL mengarah ke domain aplikasi dan Redirect URLs mengizinkan `/auth/callback` serta `/auth/reset-password/callback` pada domain yang digunakan. Template pemulihan memakai token sekali pakai. Uji dengan meminta email baru setelah menyimpan template.
