"use client";

import React, { Suspense, useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import { Product } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";
import { getAllCategories } from "@/lib/products";

interface CatalogContentProps {
  initialProducts: Product[];
  initialCount: number;
  initialPage: number;
  initialQuery: string;
  initialCategory: string;
  initialPrice: string;
  initialSort: "terlaris" | "termurah" | "termahal" | "rating";
}

const ranges: Record<string, [number, number]> = {
  "100-175": [100000, 175000], "150-225": [150000, 225000], "200-350": [200000, 350000],
};

function CategoryFromUrl({ onChange }: { onChange: (category: string) => void }) {
  const params = useSearchParams();
  const category = params.get("kategori") || "Semua";
  useEffect(() => { onChange(category); }, [category, onChange]);
  return null;
}

export function CatalogContent({ initialProducts, initialCount, initialPage, initialQuery, initialCategory, initialPrice, initialSort }: CatalogContentProps) {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState(initialSort);
  const [pricePreset, setPricePreset] = useState(initialPrice);
  const [products, setProducts] = useState(initialProducts);
  const [count, setCount] = useState(initialCount);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const initializedRef = useRef(false);
  const initialRequestRef = useRef(true);
  const [showFilters, setShowFilters] = useState(false);

  const categories = useMemo(() => ["Semua", ...getAllCategories()], []);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      return;
    }
    const timeout = window.setTimeout(() => {
      setQuery(queryInput);
      setPage(1);
    }, 180);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [queryInput]);

  useEffect(() => {
    setQueryInput(initialQuery);
    setQuery(initialQuery);
    setSelectedCategory(initialCategory);
    setSortBy(initialSort);
    setPricePreset(initialPrice);
    setProducts(initialProducts);
    setCount(initialCount);
    setPage(initialPage);
  }, [initialQuery, initialCategory, initialSort, initialPrice, initialProducts, initialCount, initialPage]);

  const handleResetFilter = () => {
    setQueryInput("");
    setQuery("");
    setSelectedCategory("Semua");
    setSortBy("terlaris");
    setPricePreset("all");
    setPage(1);
  };

  const isFiltered =
    queryInput.trim() !== "" ||
    selectedCategory !== "Semua" ||
    pricePreset !== "all" ||
    sortBy !== "terlaris";

  useEffect(() => {
    if (initialRequestRef.current) {
      initialRequestRef.current = false;
      return;
    }
    const range = ranges[pricePreset];
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const params = new URLSearchParams({
          q: query, category: selectedCategory, sort: sortBy, page: String(page),
        });
        if (range) {
          params.set("min", String(range[0]));
          params.set("max", String(range[1]));
        }
        const response = await fetch(`/api/catalog?${params}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json() as { products?: Product[]; count?: number; page?: number; error?: string };
        if (!response.ok || !data.products) throw new Error(data.error || "Katalog gagal dimuat.");
        setProducts(data.products);
        setCount(data.count ?? 0);
        setPage(data.page ?? 1);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadError(true);
        setProducts([]);
        setCount(0);
      } finally {
        setLoading(false);
      }
    }, query === initialQuery ? 0 : 180);
    return () => window.clearTimeout(timeout);
  }, [query, selectedCategory, pricePreset, sortBy, page, initialQuery, retryNonce]);

  return (
    <div className="space-y-8">
      <Suspense fallback={null}><CategoryFromUrl onChange={setSelectedCategory} /></Suspense>
      {/* Search Bar & Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-plum-100 shadow-sm space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-plum-600">
            Katalog
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-plum-900">
            Temukan Buket Sempurnamu
          </h1>
          <p className="text-sm text-plum-800/70">
            Pilihan buket terbaik untuk setiap momen istimewa
          </p>
        </div>

        {/* Input Search */}
        <div className="relative max-w-2xl mx-auto">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-plum-400" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Cari nama buket atau kata kunci..."
            className="w-full pl-12 pr-12 py-3.5 bg-pastel-bg border border-plum-200 rounded-full text-sm text-plum-900 placeholder:text-plum-800/70 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 transition-all"
          />
          {queryInput ? <button type="button" aria-label="Hapus pencarian" onClick={() => { setQueryInput(""); setQuery(""); setPage(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-full text-plum-700 hover:bg-plum-100">×</button> : null}
        </div>

        {/* Category Pills */}
        <div className="flex items-center justify-center flex-wrap gap-2 pt-2">
          {categories.map((kat) => {
            const isSelected = selectedCategory === kat;
            return (
              <button
                key={kat}
                type="button"
                onClick={() => { setSelectedCategory(kat); setPage(1); }}
                className={`min-h-11 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 ${
                  isSelected
                    ? "bg-plum-900 text-white shadow-sm"
                    : "bg-pastel-pink/70 text-plum-800 hover:bg-pastel-rose border border-plum-100"
                }`}
              >
                {kat === "Semua" ? "Semua Momen" : kat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Bar & Sorting Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-plum-100 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
              showFilters
                ? "bg-plum-100 text-plum-900 border-plum-300"
                : "bg-pastel-bg text-plum-800 border-plum-200 hover:bg-plum-50"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filter Rentang Harga</span>
          </button>

          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilter}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hapus Filter</span>
            </button>
          )}
        </div>

        {(queryInput.trim() || selectedCategory !== "Semua" || pricePreset !== "all") ? <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-plum-100 bg-white px-4 py-3 text-xs">
          <span className="font-semibold text-plum-800">Filter aktif:</span>
          {queryInput.trim() ? <button type="button" onClick={() => { setQueryInput(""); setQuery(""); setPage(1); }} className="rounded-full bg-pastel-pink px-3 py-1.5 font-semibold text-plum-800">Pencarian: {queryInput.trim()} ×</button> : null}
          {selectedCategory !== "Semua" ? <button type="button" onClick={() => { setSelectedCategory("Semua"); setPage(1); }} className="rounded-full bg-pastel-pink px-3 py-1.5 font-semibold text-plum-800">Kategori: {selectedCategory} ×</button> : null}
          {pricePreset !== "all" ? <button type="button" onClick={() => { setPricePreset("all"); setPage(1); }} className="rounded-full bg-pastel-pink px-3 py-1.5 font-semibold text-plum-800">Harga: {ranges[pricePreset]?.[0] ? `Rp${ranges[pricePreset][0].toLocaleString("id-ID")}–Rp${ranges[pricePreset][1].toLocaleString("id-ID")}` : ""} ×</button> : null}
          <button type="button" onClick={handleResetFilter} className="ml-auto font-bold text-rose-600 hover:text-rose-700">Reset semua</button>
        </div> : null}

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span role="status" aria-live="polite" className="text-xs font-medium text-plum-800/70">
            {loading ? <span className="inline-flex items-center gap-1"><span className="h-2 w-2 animate-pulse rounded-full bg-plum-500" />Memuat produk…</span> : `${count} produk ditemukan`}
          </span>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-by" className="text-xs text-plum-800/70 font-semibold whitespace-nowrap">
              Urutkan:
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(e) => {
                setPage(1);
                setSortBy(
                  e.target.value as "terlaris" | "termurah" | "termahal" | "rating"
                );
              }}
              className="text-xs font-semibold bg-pastel-bg border border-plum-200 rounded-xl px-3 py-2 text-plum-900 focus:outline-hidden focus:border-plum-600"
            >
              <option value="terlaris">Terlaris</option>
              <option value="termurah">Harga: Rendah ke Tinggi</option>
              <option value="termahal">Harga: Tinggi ke Rendah</option>
              <option value="rating">Rating Tertinggi</option>
            </select>
          </div>
        </div>
      </div>

      {/* Expanded Price Filter Section */}
      {showFilters && (
          <div
            className="ui-reveal overflow-hidden"
          >
            <div className="bg-white p-6 rounded-2xl border border-plum-100 shadow-2xs space-y-4">
              <h4 className="text-sm font-bold text-plum-900">Rentang Harga</h4>

              {/* Preset Buttons */}
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Semua Harga", val: "all" },
                  { label: "Rp 100.000 – Rp 175.000", val: "100-175" },
                  { label: "Rp 150.000 – Rp 225.000", val: "150-225" },
                  { label: "Rp 200.000 – Rp 350.000", val: "200-350" },
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => { setPricePreset(item.val); setPage(1); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      pricePreset === item.val
                        ? "bg-plum-900 text-white border-plum-900"
                        : "bg-pastel-bg text-plum-800 border-plum-200 hover:bg-pastel-pink"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

            </div>
          </div>
        )}

      {/* Grid Produk Hasil Filter */}
      {loadError ? (
        <div role="alert" className="bg-white p-12 text-center rounded-3xl border border-red-200 space-y-4">
          <h3 className="text-lg font-bold text-red-900">Katalog belum dapat dimuat</h3>
          <p className="text-xs sm:text-sm text-red-800/70">Periksa koneksi lalu coba lagi.</p>
          <button type="button" onClick={() => setRetryNonce((value) => value + 1)} className="px-6 py-2.5 rounded-full bg-plum-600 text-white font-semibold text-xs">Coba lagi</button>
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((prod) => (
            <div key={prod.id}>
              <ProductCard product={prod} />
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white p-12 text-center rounded-3xl border border-dashed border-plum-200 space-y-4">
          <div className="w-16 h-16 rounded-full bg-pastel-pink text-plum-700 flex items-center justify-center mx-auto text-2xl">
            🌸
          </div>
          <h3 className="text-lg font-bold text-plum-900">
            Tidak ada buket yang sesuai
          </h3>
          <p className="text-xs sm:text-sm text-plum-800/70 max-w-sm mx-auto">
            Coba gunakan kata kunci lain atau bersihkan filter pencarian dan rentang harga.
          </p>
          <button
            type="button"
            onClick={handleResetFilter}
            className="px-6 py-2.5 rounded-full bg-plum-600 text-white font-semibold text-xs shadow-sm hover:bg-plum-700 transition-colors"
          >
            Hapus Semua Filter
          </button>
        </div>
      )}
      {count > 24 ? <nav aria-label="Pagination katalog" className="flex items-center justify-between gap-3 text-xs font-semibold">
        {page > 1 ? <button type="button" onClick={() => setPage((value) => value - 1)} className="rounded-xl border border-plum-200 px-4 py-2.5">Sebelumnya</button> : <span />}
        <span>Halaman {page} / {Math.ceil(count / 24)}</span>
        {page < Math.ceil(count / 24) ? <button type="button" onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-plum-200 px-4 py-2.5">Berikutnya</button> : <span />}
      </nav> : null}
    </div>
  );
}
