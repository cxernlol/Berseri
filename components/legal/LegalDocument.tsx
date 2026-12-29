"use client";

import Link from "next/link";
import { useLanguage } from "@/components/language/LanguageProvider";
import { LanguageSwitcher } from "@/components/language/LanguageSwitcher";

type LegalPageKind = "terms" | "privacy";
type LegalSection = { title: string; paragraphs: string[]; bullets?: string[] };
type LegalCopy = { title: string; introduction: string; sections: LegalSection[] };

const phone = "+62 812-3456-7890";
const phoneHref = "tel:+6281234567890";
const address = "Jl. Bunga Indah No. 12, Bandung, Jawa Barat";

const copy: Record<"id" | "en", Record<LegalPageKind, LegalCopy>> = {
  id: {
    terms: {
      title: "Syarat & Ketentuan",
      introduction: "Syarat ini menjelaskan penggunaan situs dan pemesanan buket Kembang Berseri. Dengan menggunakan situs atau membuat pesanan, Anda menyetujui ketentuan berikut.",
      sections: [
        {
          title: "Akun dan penggunaan situs",
          paragraphs: [
            "Gunakan informasi yang benar saat membuat akun dan melakukan pemesanan. Jaga kerahasiaan kata sandi serta aktivitas yang dilakukan melalui akun Anda.",
            "Jangan menggunakan situs untuk aktivitas yang melanggar hukum, mengganggu layanan, atau mencoba mengakses akun dan data orang lain tanpa izin.",
          ],
        },
        {
          title: "Produk dan pesanan",
          paragraphs: [
            "Foto dan deskripsi produk membantu menjelaskan rangkaian yang ditawarkan. Bunga merupakan produk alami, sehingga warna, ukuran, atau susunan dapat sedikit berbeda mengikuti ketersediaan bunga, dengan tetap menjaga karakter rangkaian yang dipesan.",
            "Stok dan detail pesanan perlu dikonfirmasi oleh Kembang Berseri. Jika produk tidak tersedia atau pesanan tidak dapat dipenuhi, kami akan menghubungi Anda untuk membahas pilihan yang tersedia.",
          ],
        },
        {
          title: "Persiapan dan pengiriman",
          paragraphs: [
            "Rangkaian dibuat dengan sistem pre-order dan estimasi persiapan 3–5 hari. Pengiriman diatur setelah pesanan siap; waktu dan layanan kurir mengikuti pilihan yang tersedia untuk alamat tujuan.",
            "Pastikan nama penerima, nomor telepon, alamat, dan kode pos benar. Biaya serta pilihan pengiriman, jika berlaku, ditampilkan pada proses pemesanan.",
          ],
        },
        {
          title: "Pembayaran",
          paragraphs: [
            "Gunakan metode pembayaran yang tersedia pada checkout. Pembayaran online diproses melalui Midtrans. Saat ini koneksi Midtrans pada situs masih dalam mode sandbox atau pengujian, sehingga transaksi online merupakan simulasi dan bukan pembayaran produksi.",
            "Status pembayaran mengikuti konfirmasi dari penyedia pembayaran dan sistem pesanan. Jangan gunakan informasi pembayaran asli untuk transaksi uji coba.",
          ],
        },
        {
          title: "Pembatalan, keluhan, dan pengembalian dana",
          paragraphs: [
            "Anda dapat meminta pembatalan sebelum proses persiapan rangkaian dimulai. Setelah persiapan dimulai, pembatalan atau perubahan pesanan tidak selalu dapat dilakukan.",
            "Jika pesanan salah, rusak, atau memiliki masalah lain, hubungi kami segera setelah diterima dengan nomor pesanan dan penjelasan masalahnya. Setiap penyelesaian, termasuk pengembalian dana bila berlaku, ditangani berdasarkan kondisi pesanan dan metode pembayaran.",
            "Ketentuan ini tidak mengurangi hak konsumen yang diberikan oleh peraturan yang berlaku.",
          ],
        },
        {
          title: "Perubahan ketentuan dan kontak",
          paragraphs: [
            "Kami dapat memperbarui ketentuan ini ketika layanan atau proses pesanan berubah. Versi terbaru akan ditampilkan pada halaman ini.",
            `Untuk pertanyaan atau permintaan terkait pesanan, hubungi Kembang Berseri melalui ${phone}, Instagram @kembangberseri, atau alamat ${address}.`,
          ],
        },
      ],
    },
    privacy: {
      title: "Kebijakan Privasi",
      introduction: "Kebijakan ini menjelaskan data yang dikumpulkan Kembang Berseri, cara penggunaannya, dan pilihan Anda ketika menggunakan situs atau memesan buket.",
      sections: [
        {
          title: "Data yang kami kumpulkan",
          paragraphs: ["Kami dapat menerima data berikut saat Anda mendaftar, mengelola akun, atau membuat pesanan:"],
          bullets: [
            "Data akun seperti email, nama profil, nomor telepon, dan foto profil yang Anda pilih untuk diunggah.",
            "Data pesanan seperti nama dan nomor telepon pemesan, alamat tujuan, kota, kode pos, catatan, produk, jumlah, metode pembayaran, dan status transaksi.",
            "Data teknis minimum untuk sesi akun dan keamanan, termasuk penyedia login serta catatan login yang berhasil.",
            "Preferensi bahasa dan isi keranjang yang disimpan pada penyimpanan lokal browser Anda.",
          ],
        },
        {
          title: "Cara kami menggunakan data",
          paragraphs: ["Data digunakan untuk membuat dan mengamankan akun, memproses serta mengonfirmasi pesanan, menyiapkan pengiriman, memperbarui status pembayaran, membantu permintaan pelanggan, dan menjaga keamanan layanan. Kami hanya menggunakan data sesuai tujuan yang berkaitan dengan layanan ini atau kewajiban yang berlaku."],
        },
        {
          title: "Penyedia layanan dan pembagian data",
          paragraphs: ["Situs menggunakan Supabase untuk autentikasi, basis data, dan penyimpanan; Vercel untuk hosting; Google ketika Anda memilih login Google; serta Midtrans untuk pembayaran online. Informasi yang dibutuhkan untuk pengiriman dapat diberikan kepada kurir atau pihak pengiriman yang menangani pesanan Anda. Penyedia tersebut memproses data sesuai layanan dan kebijakan privasinya masing-masing."],
        },
        {
          title: "Pembayaran dan keamanan",
          paragraphs: ["Pembayaran online saat ini menggunakan Midtrans dalam mode sandbox/pengujian. Situs menyimpan informasi pesanan dan status transaksi yang diperlukan, bukan nomor kartu lengkap atau kata sandi pembayaran Anda. Gunakan koneksi dan perangkat yang aman, serta jangan bagikan kata sandi akun.", "Kami menerapkan perlindungan yang sesuai untuk mengurangi risiko akses atau penggunaan tanpa izin. Tidak ada layanan internet yang dapat menjamin keamanan mutlak."],
        },
        {
          title: "Penyimpanan dan pilihan Anda",
          paragraphs: ["Data akun disimpan selama diperlukan untuk menyediakan layanan. Catatan pesanan dan transaksi dapat tetap disimpan setelah akun dihapus jika diperlukan untuk menyelesaikan pesanan, menangani sengketa, menjaga keamanan, atau memenuhi kewajiban yang berlaku.", "Anda dapat meminta akses, koreksi, atau penghapusan data akun dengan menghubungi kami. Permintaan akan diproses sesuai kewajiban layanan dan peraturan yang berlaku."],
        },
        {
          title: "Perubahan dan kontak privasi",
          paragraphs: ["Kami dapat memperbarui kebijakan ini saat cara situs mengelola data berubah. Versi terbaru akan ditampilkan pada halaman ini.", `Untuk pertanyaan privasi atau permintaan atas data Anda, hubungi Kembang Berseri melalui ${phone}, Instagram @kembangberseri, atau alamat ${address}.`],
        },
      ],
    },
  },
  en: {
    terms: {
      title: "Terms and Conditions",
      introduction: "These terms explain how to use the Kembang Berseri website and place a bouquet order. By using the site or placing an order, you agree to the following terms.",
      sections: [
        {
          title: "Accounts and site use",
          paragraphs: [
            "Provide accurate information when creating an account or placing an order. Keep your password private and protect activity carried out through your account.",
            "Do not use the site for unlawful activity, to disrupt the service, or to access another person’s account or data without permission.",
          ],
        },
        {
          title: "Products and orders",
          paragraphs: [
            "Product photos and descriptions illustrate the arrangements we offer. Flowers are natural products, so colors, sizes, and placement may vary slightly with flower availability while preserving the character of the ordered arrangement.",
            "Stock and order details are subject to confirmation by Kembang Berseri. If a product is unavailable or an order cannot be fulfilled, we will contact you to discuss the available options.",
          ],
        },
        {
          title: "Preparation and delivery",
          paragraphs: [
            "Arrangements are made as pre-orders, with an estimated preparation time of 3–5 days. Delivery is arranged after the order is ready; courier service and timing depend on the options available for the destination.",
            "Please provide an accurate recipient name, phone number, address, and postal code. Delivery options and charges, when applicable, are shown during checkout.",
          ],
        },
        {
          title: "Payment",
          paragraphs: [
            "Use a payment method shown at checkout. Online payments are processed through Midtrans. The Midtrans connection on this site is currently in sandbox/testing mode, so online transactions are simulations and are not production payments.",
            "Payment status follows confirmation from the payment provider and order system. Do not use real payment information for test transactions.",
          ],
        },
        {
          title: "Cancellation, complaints, and refunds",
          paragraphs: [
            "You may request cancellation before bouquet preparation begins. Once preparation has started, cancellation or changes may not be possible.",
            "If an order is incorrect, damaged, or has another issue, contact us promptly after delivery with the order number and a description of the issue. Resolutions, including a refund where applicable, are handled based on the order circumstances and payment method.",
            "These terms do not limit consumer rights provided by applicable law.",
          ],
        },
        {
          title: "Changes and contact",
          paragraphs: [
            "We may update these terms when our services or order process change. The latest version will appear on this page.",
            `For questions or order requests, contact Kembang Berseri at ${phone}, on Instagram @kembangberseri, or at ${address}.`,
          ],
        },
      ],
    },
    privacy: {
      title: "Privacy Policy",
      introduction: "This policy explains what data Kembang Berseri collects, how we use it, and the choices available to you when using the site or ordering a bouquet.",
      sections: [
        {
          title: "Data we collect",
          paragraphs: ["We may receive the following data when you register, manage an account, or place an order:"],
          bullets: [
            "Account data such as email, profile name, phone number, and a profile photo you choose to upload.",
            "Order data such as the customer’s name and phone number, delivery address, city, postal code, notes, products, quantities, payment method, and transaction status.",
            "Minimum technical data for account sessions and security, including the sign-in provider and successful login records.",
            "Language preference and cart contents stored in your browser’s local storage.",
          ],
        },
        {
          title: "How we use data",
          paragraphs: ["We use data to create and secure accounts, process and confirm orders, arrange delivery, update payment status, respond to customer requests, and protect the service. We use data only for purposes related to this service or applicable obligations."],
        },
        {
          title: "Service providers and sharing",
          paragraphs: ["The site uses Supabase for authentication, database, and storage; Vercel for hosting; Google when you choose Google sign-in; and Midtrans for online payments. Information needed for delivery may be shared with the courier or delivery provider handling your order. These providers process data under their own service terms and privacy policies."],
        },
        {
          title: "Payments and security",
          paragraphs: ["Online payments currently use Midtrans in sandbox/testing mode. The site stores order and transaction-status information needed to manage the order, not your full card number or payment password. Use a secure connection and device, and do not share your account password.", "We use appropriate safeguards to reduce the risk of unauthorized access or use. No internet service can guarantee absolute security."],
        },
        {
          title: "Storage and your choices",
          paragraphs: ["Account data is kept for as long as needed to provide the service. Order and transaction records may remain after an account is deleted when needed to complete an order, handle a dispute, protect security, or meet applicable obligations.", "You may request access to, correction of, or deletion of account data by contacting us. Requests are handled subject to service obligations and applicable law."],
        },
        {
          title: "Changes and privacy contact",
          paragraphs: ["We may update this policy when the site’s data practices change. The latest version will appear on this page.", `For privacy questions or requests about your data, contact Kembang Berseri at ${phone}, on Instagram @kembangberseri, or at ${address}.`],
        },
      ],
    },
  },
};

export function LegalDocument({ kind }: { kind: LegalPageKind }) {
  const { language } = useLanguage();
  const document = copy[language][kind];

  return (
    <main className="min-h-screen bg-pastel-bg px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold text-plum-800 hover:text-plum-600">
            {language === "id" ? "← Kembali ke Beranda" : "← Back to Home"}
          </Link>
          <LanguageSwitcher />
        </div>
        <article className="rounded-3xl border border-plum-100 bg-white px-6 py-8 shadow-sm sm:px-10 sm:py-10">
          <h1 className="text-3xl font-extrabold tracking-tight text-plum-950 sm:text-4xl">{document.title}</h1>
          <p className="mt-4 text-base leading-7 text-plum-800">{document.introduction}</p>
          <div className="mt-8 space-y-8">
            {document.sections.map((section) => (
              <section key={section.title} className="space-y-3">
                <h2 className="text-lg font-bold text-plum-950">{section.title}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-sm leading-7 text-plum-800">{paragraph}</p>
                ))}
                {section.bullets ? (
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-7 text-plum-800">
                    {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  );
}
