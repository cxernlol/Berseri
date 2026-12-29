"use client";

import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { useLanguage } from "@/components/language/LanguageProvider";

const content = {
  terms: {
    id: { title: "Syarat & Ketentuan", sections: [
      ["Pemesanan", "Pastikan nama, alamat, dan detail pesanan sudah benar sebelum membayar. Ketersediaan mengikuti stok yang tercatat saat checkout."],
      ["Pembayaran", "Pembayaran harus diselesaikan sebelum batas waktu yang ditampilkan. Pesanan yang kedaluwarsa dapat dibatalkan dan stok dikembalikan."],
      ["Persiapan dan pengiriman", "Buket disiapkan dengan estimasi pre-order 3–5 hari. Waktu pengiriman bergantung pada ekspedisi dan kondisi pengiriman."],
      ["Pembatalan dan masalah pesanan", "Pembatalan dapat diminta sebelum persiapan dimulai. Pesanan bermasalah ditinjau per kasus. Hubungi kami melalui kontak di footer dengan nomor pesanan."],
    ] },
    en: { title: "Terms & Conditions", sections: [
      ["Ordering", "Check your name, address, and order details before paying. Availability follows the stock recorded at checkout."],
      ["Payment", "Complete payment before the displayed deadline. Expired orders may be cancelled and stock returned."],
      ["Preparation and delivery", "Bouquets have an estimated pre-order preparation time of 3–5 days. Delivery time depends on the courier and delivery conditions."],
      ["Cancellation and order issues", "You may request cancellation before preparation begins. Problem orders are reviewed individually. Contact us using the footer details and include your order number."],
    ] },
  },
  privacy: {
    id: { title: "Kebijakan Privasi", sections: [
      ["Data yang digunakan", "Kami menggunakan informasi akun, kontak, alamat, dan rincian pesanan yang kamu berikan untuk menjalankan layanan dan memenuhi pesanan."],
      ["Pembayaran dan layanan pendukung", "Informasi yang diperlukan dapat diproses oleh penyedia pembayaran, autentikasi, email, dan pengiriman untuk menyelesaikan layanan terkait."],
      ["Penyimpanan dan keamanan", "Data disimpan selama diperlukan untuk pengelolaan akun, transaksi, dan kewajiban yang berlaku. Akses dibatasi sesuai kebutuhan layanan."],
      ["Permintaan terkait data", "Untuk meminta akses, koreksi, atau penghapusan data akun, hubungi kami melalui kontak di footer. Riwayat transaksi dapat disimpan jika diperlukan untuk kewajiban yang berlaku."],
    ] },
    en: { title: "Privacy Policy", sections: [
      ["Data we use", "We use the account, contact, address, and order information you provide to operate the service and fulfil orders."],
      ["Payments and service providers", "Necessary information may be processed by payment, authentication, email, and delivery providers to complete the relevant service."],
      ["Storage and security", "Data is retained as needed for account and transaction management and applicable obligations. Access is limited to service needs."],
      ["Data requests", "To request access, correction, or deletion of account data, contact us using the footer details. Transaction records may be retained where required."],
    ] },
  },
};

export function LegalPage({ kind }: { kind: keyof typeof content }) {
  const { language } = useLanguage();
  const page = content[kind][language];
  return <>
    <Navbar />
    <main data-no-translate className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:py-16">
      <h1 className="text-3xl font-bold text-plum-900">{page.title}</h1>
      <div className="mt-8 space-y-6">{page.sections.map(([title, text]) => <section key={title}>
        <h2 className="text-lg font-semibold text-plum-900">{title}</h2>
        <p className="mt-2 text-sm leading-7 text-plum-800">{text}</p>
      </section>)}</div>
    </main>
    <Footer />
  </>;
}
