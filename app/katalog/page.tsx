import React, { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { getCatalogPage } from "@/lib/products-server";
import { CatalogContent } from "@/components/catalog/CatalogContent";

const catalogDescription =
  "Jelajahi koleksi buket bunga segar terbaik untuk wisuda, anniversary, ulang tahun, pernikahan, dan duka cita di Kembang Berseri.";

export const metadata = {
  title: "Katalog Buket Bunga",
  description: catalogDescription,
  alternates: {
    canonical: "/katalog",
  },
  openGraph: {
    url: "/katalog",
    title: "Katalog Buket Bunga | Kembang Berseri",
    description: catalogDescription,
  },
};

type Search = { q?: string | string[]; kategori?: string | string[]; harga?: string | string[]; urut?: string | string[]; page?: string | string[] };
const one = (value?: string | string[]) => Array.isArray(value) ? value[0] : value;

export default function CatalogPage({ searchParams }: { searchParams: Promise<Search> }) {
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

async function CatalogProducts({ searchParams }: { searchParams: Promise<Search> }) {
  await connection();
  const params = await searchParams;
  const q = one(params.q)?.trim().slice(0, 100) ?? "";
  const category = one(params.kategori) ?? "Semua";
  const harga = one(params.harga) ?? "all";
  const sort = one(params.urut) ?? "terlaris";
  const pageValue = Number(one(params.page) ?? 1);
  const range = harga === "100-175" ? [100000, 175000] : harga === "150-225" ? [150000, 225000] : harga === "200-350" ? [200000, 350000] : [0, 0];
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? Math.min(pageValue, 1000) : 1;
  const result = await getCatalogPage({
    query: q,
    category,
    minPrice: range[0] || undefined,
    maxPrice: range[1] || undefined,
    sortBy: ["terlaris", "termurah", "termahal", "rating"].includes(sort) ? sort as "terlaris" | "termurah" | "termahal" | "rating" : "terlaris",
    page,
  });
  const totalPages = Math.max(1, Math.ceil(result.count / result.pageSize));
  if (page > totalPages) {
    const redirectParams = new URLSearchParams({ q, kategori: category, harga: ["100-175","150-225","200-350"].includes(harga) ? harga : "all", urut: sort, page: String(totalPages) });
    redirect(`/katalog?${redirectParams}`);
  }
  return <CatalogContent key={`${q}|${category}|${harga}|${sort}|${result.page}`} initialProducts={result.products} initialCount={result.count} initialPage={result.page} initialQuery={q} initialCategory={category} initialPrice={["100-175","150-225","200-350"].includes(harga) ? harga : "all"} initialSort={["terlaris", "termurah", "termahal", "rating"].includes(sort) ? sort as "terlaris" | "termurah" | "termahal" | "rating" : "terlaris"} />;
}
