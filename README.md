# 🌸 Berseri — Artisanal Florist Boutique & E-Commerce

[![CI/CD Pipeline](https://github.com/cxernlol/Berseri/actions/workflows/ci.yml/badge.svg)](https://github.com/cxernlol/Berseri/actions/workflows/ci.yml)
[![Vercel Deployment](https://img.shields.io/badge/Vercel-Live%20Demo-black?logo=vercel&logoColor=white)](https://kembangberseri.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.3-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![Bun](https://img.shields.io/badge/Bun-1.4.2-fbf0df?logo=bun&logoColor=black)](https://bun.sh/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

**Berseri** adalah aplikasi web toko bunga modern (*artisanal florist boutique*) yang dirancang dengan estetika visual elegan, animasi dinamis, serta pengalaman belanja buket bunga yang intuitif dan menyenangkan.

🌐 **Live Demo:** [https://kembangberseri.my.id/](https://kembangberseri.my.id/)

---

## ✨ Fitur Utama

- **💐 Katalog Bunga Tematik & Interaktif**: Rangkaian buket untuk berbagai momen spesial (Wisuda, Ulang Tahun, Anniversary, Pernikahan, Ucapan Selamat, dan Bela Sungkawa) dengan filter kategori instan.
- **🔍 Detail Produk Lengkap**: Informasi detail isi paket, makna filosofi bunga, pilihan kustomisasi (jumlah tangkai, warna pita, tambahan cokelat), dan ulasan pelanggan.
- **🛒 Keranjang Belanja Dinamis**: Dilengkapi *Slide-out Cart Drawer* dan halaman keranjang penuh dengan kalkulasi subtotal dan diskon otomatis secara real-time.
- **💌 Pesan Kartu Ucapan & Penjadwalan**: Form checkout terintegrasi dengan opsi penulisan pesan kartu ucapan custom dan tanggal pengiriman bunga.
- **🪄 Interaksi & Animasi Halus (React Bits & Motion)**:
  - Partikel kelopak bunga melayang di latar belakang menggunakan canvas 2D ringan (*Petal Canvas*).
  - Efek 3D *Card Tilt* dan *Spotlight* pada kartu produk.
  - Notifikasi *Toast* responsif saat menambah produk atau wishlist.
- **📱 Responsif & Mobile-First**: Tampilan optimal di perangkat smartphone, tablet, maupun desktop.
- **🎨 Skema Warna 60-30-10 yang Terkurasi**: Palet *Warm Ivory & Soft Blossom* (`#FAF7F5` / `#2C1820` / `#D44976`) untuk memaksimalkan fokus keindahan foto rangkaian bunga.

---

## 🛠️ Tech Stack

| Layer | Teknologi | Deskripsi |
|---|---|---|
| **Framework** | [Next.js 16](https://nextjs.org/) | App Router, Turbopack, Partial Prerendering (PPR) |
| **Runtime & Package Manager** | [Bun](https://bun.sh/) | Runtime JavaScript ultra-cepat & manajemen paket |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) | Static type safety di seluruh komponen |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | Engine utility-first CSS generasi terbaru |
| **Animation** | [Motion](https://motion.dev/) | Animasi gesture, layout transition, dan micro-interactions |
| **Icons** | [Lucide React](https://lucide.dev/) | Set ikon modern dan konsisten |
| **CI/CD** | [GitHub Actions](https://github.com/features/actions) | Otomatisasi pengujian lint dan build dengan runner Bun |
| **Deployment** | [Vercel](https://vercel.com/) | Global Edge Network dengan serverless rendering |

---

## 📂 Struktur Proyek

```text
Berseri/
├── .github/
│   └── workflows/
│       └── ci.yml             # Pipeline GitHub Actions (CI & CD Bun)
├── app/
│   ├── checkout/              # Halaman formulir pemesanan & pengiriman
│   ├── daftar/                # Halaman registrasi akun
│   ├── katalog/               # Halaman katalog lengkap & pencarian
│   │   └── [slug]/            # Halaman detail masing-masing buket
│   ├── keranjang/             # Halaman ringkasan keranjang belanja
│   ├── masuk/                 # Halaman login
│   ├── tentang/               # Halaman cerita brand & visi Berseri
│   ├── globals.css            # Desain token, tema warna, & font
│   ├── layout.tsx             # Root layout dengan Navbar & Footer
│   └── page.tsx               # Halaman beranda (Hero, Featured, Testimoni)
├── components/
│   ├── cart/                  # Komponen CartDrawer & CartView
│   ├── catalog/               # Komponen filter & daftar katalog
│   ├── checkout/              # Form checkout & ringkasan pesanan
│   ├── common/                # Navbar, Footer, HeroSlider
│   ├── product/               # ProductCard & ProductDetailClient
│   ├── reactbits/             # PetalCanvas, TiltCard, SpotlightCard, FadeIn
│   └── ui/                    # Toast notifications & UI primitives
├── context/
│   └── CartContext.tsx        # Global state management keranjang belanja
├── data/
│   └── products.ts            # Data katalog buket bunga & ulasan
├── types/
│   └── index.ts               # Type definitions (Product, CartItem, dll.)
├── bun.lock                   # Lockfile dependensi Bun
└── package.json               # Konfigurasi dependensi dan scripts
```

---

## 🚀 Memulai (Local Development)

### 1. Prasyarat
Pastikan Anda telah memasang **[Bun](https://bun.sh/)** di komputer Anda:
```bash
bun --version
```
*(Atau Anda juga dapat menggunakan Node.js 20+ dengan npm / pnpm).*

### 2. Kloning Repository
```bash
git clone https://github.com/cxernlol/Berseri.git
cd Berseri
```

### 3. Pasang Dependensi
```bash
bun install
```

### 4. Jalankan Development Server
```bash
bun dev
```
Buka browser di **[http://localhost:3000](http://localhost:3000)**.

### Invoice email pembayaran

Invoice dikirim melalui Resend saat pembayaran berubah menjadi `paid` melalui Midtrans atau saat admin menandai pembayaran diterima. Email checkout diprioritaskan, lalu email akun jika checkout kosong. Pesanan tanpa email tidak menerima invoice.

1. Jalankan [migrasi antrean invoice](supabase/migrations/20261230120000_payment_invoice_email.sql) di Supabase sebelum deploy kode ini.
2. Di Vercel, isi `RESEND_API_KEY` dengan API key Resend dan `RESEND_FROM_EMAIL` dengan alamat pengirim dari domain yang sudah diverifikasi, misalnya `Kembang Berseri <invoice@kembangberseri.my.id>`.
3. Isi `CRON_SECRET` dengan nilai acak yang panjang. Vercel Cron mencoba ulang invoice yang belum terkirim setiap hari. Pengiriman pertama dicoba segera setelah pembayaran diterima.
4. Deploy ulang setelah mengisi variabel. Konfigurasi SMTP Supabase Auth tetap digunakan untuk email autentikasi.

Gunakan pesanan sandbox untuk memeriksa invoice. Penerimaan oleh Resend tercatat di `invoice_emails.sent_at`. Pesanan lama tidak dikirim otomatis.

### Supabase Auth

For password recovery, set **Authentication → Email Templates → Reset Password** to the contents of [recovery.html](supabase/templates/recovery.html). The template uses the Site URL and a single-use token hash verified by the application. Set the Site URL to `https://kembangberseri.my.id` and request a new email after saving. The old email links keep their original format.

Tambahkan `NEXT_PUBLIC_SANDBOX_SUPABASE_URL`, `NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY`, `SANDBOX_SUPABASE_URL`, and `SANDBOX_SUPABASE_SECRET_KEY` to `.env.local`. Enable email/password sign-in in Supabase Auth. In **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**, allow `http://localhost:3000/auth/callback`, `https://kembangberseri.vercel.app/auth/callback`, `https://kembangberseri.my.id/auth/callback`, and `https://www.kembangberseri.my.id/auth/callback` for Google sign-in. For password recovery, also allow `http://localhost:3000/auth/reset-password/callback`, `https://kembangberseri.my.id/auth/reset-password/callback`, and `https://www.kembangberseri.my.id/auth/reset-password/callback`. The dedicated recovery callback avoids query-string allowlist mismatches and returns to `/reset-password`. Configure Resend as Supabase's custom SMTP provider to deliver auth emails and check its sender domain verification before testing password recovery.

Apply [`supabase/migrations/20261201000000_user_logins.sql`](supabase/migrations/20261201000000_user_logins.sql) in the Supabase SQL Editor to create the RLS-protected login history table. It records the user ID, sign-in provider, and timestamp for successful email and Google sign-ins.

Create admin accounts directly in Supabase Auth; admins do not need to register themselves. After confirming the account email, add that email to `admin_users` to grant access to `/admin`. Other signed-in users land on `/dashboard`. Never commit `.env.local`, passwords, or the Supabase secret key.

For a sandbox admin login example, create `admin@kembangberseri.com` under **Supabase Dashboard → Authentication → Users → Add user**, set its password there, and confirm the email. Then add the same email to `public.admin_users` in the SQL Editor. Sign in through `/masuk`; this account will open `/admin`. Set the password privately in Supabase rather than storing it in this repository.

To enable Supabase-backed products, stock, orders, and customers, run [`supabase/migrations/20261201120000_store_sync.sql`](supabase/migrations/20261201120000_store_sync.sql) in the Supabase SQL Editor. It seeds the current catalog. Existing stock quantities are unknown, so stock tracking starts disabled for seeded products; enter a real count and enable tracking in `/admin` before relying on stock enforcement. New products start with stock tracking enabled.

---

## 📦 Perintah Script yang Tersedia

| Script | Perintah | Deskripsi |
|---|---|---|
| **Development** | `bun dev` | Menjalankan server dev dengan Next.js Turbopack |
| **Build** | `bun run build` | Mengompilasi dan mengoptimasi aplikasi untuk produksi |
| **Start** | `bun start` | Menjalankan server produksi lokal hasil build |
| **Lint** | `bun run lint` | Menjalankan audit kode dengan ESLint |

---

## 🔄 Alur CI/CD

Repository ini telah dikonfigurasi dengan pipeline otomatis pada file [`.github/workflows/ci.yml`](.github/workflows/ci.yml):

1. **Continuous Integration (CI)**:
   - Dijalankan di setiap *push* dan *pull request* ke branch `main`.
   - Menyiapkan environment **Bun**.
   - Memeriksa kode dengan `bun run lint`.
   - Menguji kompilasi dengan `bun run build`.
2. **Continuous Deployment (CD)**:
   - Terintegrasi langsung dengan platform **Vercel** untuk auto-deploy saat branch `main` diperbarui.
   - Menyediakan *Preview Deployment* otomatis untuk setiap Pull Request.

---

## 📄 Lisensi

Didistribusikan di bawah Lisensi [MIT](LICENSE).
Dikembangkan dengan ❤️ untuk menghadirkan keindahan bunga di setiap momen berharga.
