"use client";

import { useLanguage } from "@/components/language/LanguageProvider";

export function AdminDataError({ section }: { section: string }) {
  const { language } = useLanguage();
  const englishSections: Record<string, string> = {
    ringkasan: "overview",
    pesanan: "orders",
    produk: "products",
    pelanggan: "customers",
    laporan: "reports",
    konten: "content",
  };
  const title = language === "en"
    ? `${englishSections[section] ?? section} data is unavailable`
    : `Data ${section} belum tersedia`;
  const description = language === "en"
    ? "Dashboard data is always loaded from Supabase. Make sure all migrations in supabase/migrations have run and the database is accessible, then reload this page."
    : "Data dashboard selalu dimuat dari Supabase. Pastikan semua migrasi di folder supabase/migrations sudah dijalankan dan database dapat diakses, lalu muat ulang halaman ini.";
  return (
    <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
      <h2 className="font-bold">{title}</h2>
      <p className="mt-2 leading-6">{description}</p>
    </div>
  );
}
