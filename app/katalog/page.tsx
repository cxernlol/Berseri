import React, { Suspense } from "react";
import { connection } from "next/server";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { getCatalogPage } from "@/lib/products-server";
import { CatalogContent } from "@/components/catalog/CatalogContent";

export const metadata = {
  title: "Katalog Buket Bunga - Kembang Berseri Bandung",
  description:
    "Jelajahi koleksi buket bunga segar terbaik untuk wisuda, anniversary, ulang tahun, pernikahan, dan duka cita di Kembang Berseri.",
};

export default function CatalogPage({ searchParams }: { searchParams: Promise<{ q?: string; kategori?: string; harga?: string; urut?: string; page?: string }> }) {
  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 bg-pastel-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="text-center py-20 text-plum-700 font-semibold text-sm">
                Memuat katalog bunga...
              </div>
            }
          >
            <CatalogProducts searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <Footer />
    </>
  );
}

async function CatalogProducts({ searchParams }: { searchParams: Promise<{ q?: string; kategori?: string; harga?: string; urut?: string; page?: string }> }) {
  await connection();
  const params = await searchParams;
  const range = params.harga === "100-175" ? [100000, 175000] : params.harga === "150-225" ? [150000, 225000] : params.harga === "200-350" ? [200000, 350000] : [0, 0];
  const page = Number(params.page ?? 1);
  const result = await getCatalogPage({
    query: params.q?.trim().slice(0, 100),
    category: params.kategori ?? "Semua",
    minPrice: range[0] || undefined,
    maxPrice: range[1] || undefined,
    sortBy: ["terlaris", "termurah", "termahal", "rating"].includes(params.urut ?? "") ? params.urut as "terlaris" | "termurah" | "termahal" | "rating" : "terlaris",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  });
  return <CatalogContent initialProducts={result.products} initialCount={result.count} initialPage={result.page} initialQuery={params.q?.trim() ?? ""} initialCategory={params.kategori ?? "Semua"} initialPrice={params.harga ?? "all"} initialSort={["terlaris", "termurah", "termahal", "rating"].includes(params.urut ?? "") ? params.urut as "terlaris" | "termurah" | "termahal" | "rating" : "terlaris"} />;
}
