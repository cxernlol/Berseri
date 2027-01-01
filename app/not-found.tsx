import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-pastel-bg px-4 py-24">
      <div className="max-w-md text-center">
        <p className="font-brand text-5xl text-plum-700">404</p>
        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-plum-900">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-plum-800/80">
          Buket yang kamu cari mungkin sudah dipindahkan atau tidak tersedia lagi.
          Yuk, jelajahi katalog kami.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/katalog"
            className="inline-flex px-6 py-3 rounded-full bg-plum-900 text-white text-xs font-bold uppercase tracking-wider hover:bg-plum-800 transition-colors"
          >
            Lihat Katalog
          </Link>
          <Link
            href="/"
            className="inline-flex px-6 py-3 rounded-full border border-plum-200 bg-white text-plum-900 text-xs font-bold uppercase tracking-wider hover:bg-plum-50 transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
