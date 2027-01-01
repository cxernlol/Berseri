"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, Star, ShoppingCart, Heart } from "lucide-react";
import { Product } from "@/types";
import { formatRupiah } from "@/lib/utils";
import { canOptimizeProductImage } from "@/lib/products/product-image";
import { useAddToCart, useCart } from "@/context/CartContext";
import { useToast } from "@/components/ui/Toast";

interface ProductCardProps {
  product: Product;
  imageSizes?: string;
}

export function ProductCard({ product, imageSizes = "(max-width: 640px) 44vw, (max-width: 1024px) 50vw, 25vw" }: ProductCardProps) {
  const addToCart = useAddToCart();
  const { openCart } = useCart();
  const { showToast } = useToast();
  const [isLiked, setIsLiked] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const soldOut = product.stockTracked && (product.stockQuantity ?? 0) < 1;
  const lowStock = product.stockTracked && (product.stockQuantity ?? 0) > 0 && (product.stockQuantity ?? 0) < 10;

  useEffect(() => () => {
    for (const timer of timersRef.current) clearTimeout(timer);
  }, []);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut) {
      showToast("Produk ini sedang habis.", "info");
      return;
    }
    if (!addToCart(product, 1)) {
      showToast("Stok produk tidak mencukupi.", "error");
      return;
    }
    for (const timer of timersRef.current) clearTimeout(timer);
    setJustAdded(true);
    showToast(`"${product.nama}" ditambahkan ke keranjang!`, "success");
    timersRef.current = [
      setTimeout(() => openCart(), 320),
      setTimeout(() => setJustAdded(false), 1200),
    ];
  };

  const handleToggleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsLiked((prev) => !prev);
    showToast(
      !isLiked
        ? `"${product.nama}" disimpan ke wishlist!`
        : `Dihapus dari wishlist.`,
      "info"
    );
  };

  return (
      <article className="group relative flex flex-col h-full bg-white border border-plum-100 rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-plum-300 transition-colors duration-200">
        <Link href={`/katalog/${product.slug}`} className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-plum-600">
          <span className="sr-only">Lihat detail {product.nama}</span>
        </Link>
        <div className="flex flex-1 flex-col">
          {/* Gambar buket */}
          <div className="relative aspect-4/3 w-full overflow-hidden bg-pastel-pink/40">
            <Image
              src={product.gambar}
              alt={product.nama}
              fill
              unoptimized={!canOptimizeProductImage(product.gambar)}
              sizes={imageSizes}
              className="object-cover motion-safe:group-hover:scale-[1.02] transition-transform duration-200 ease-out"
            />

            {/* Badge Label */}
            {product.label && (
              <div className="absolute top-2 left-2 z-10 sm:top-3 sm:left-3">
                <span className="inline-block px-2 py-0.5 text-[10px] font-bold tracking-wide rounded-full bg-plum-900/90 text-white shadow-sm backdrop-blur-xs sm:px-2.5 sm:py-1 sm:text-[11px]">
                  {product.label}
                </span>
              </div>
            )}

            {/* Wishlist Button */}
            <button
              type="button"
              onClick={handleToggleLike}
              className="absolute top-2 right-2 z-20 grid h-11 w-11 place-items-center rounded-full bg-white/80 backdrop-blur-xs text-plum-900 hover:bg-white shadow-xs transition-transform ui-press sm:top-3 sm:right-3"
              aria-label={isLiked ? `Hapus ${product.nama} dari wishlist` : `Simpan ${product.nama} ke wishlist`}
              aria-pressed={isLiked}
            >
              <Heart
                className={`w-3.5 h-3.5 transition-colors sm:w-4 sm:h-4 ${
                  isLiked
                    ? "fill-rose-500 text-rose-500 scale-110"
                    : "text-plum-700 hover:text-rose-500"
                }`}
              />
            </button>

            {/* Kategori tag overlay */}
            <div className="pointer-events-none absolute bottom-2 left-2 z-10 flex flex-wrap gap-1 sm:bottom-3 sm:left-3">
              {product.kategori.slice(0, 2).map((kat, index) => (
                <span
                  key={kat}
                  className={`${index > 0 ? "hidden sm:inline-block" : "inline-block"} px-1.5 py-0.5 text-[9px] font-medium rounded-md bg-white/90 text-plum-900 shadow-xs backdrop-blur-xs sm:px-2 sm:text-[10px]`}
                >
                  {kat}
                </span>
              ))}
            </div>
          </div>

          {/* Info Konten */}
          <div className="p-2.5 sm:p-5 flex flex-col grow justify-between gap-2 sm:gap-3">
            <div>
              <h3 data-no-translate className="text-[13px] leading-snug sm:text-base font-bold text-plum-900 line-clamp-2 group-hover:text-plum-600 transition-colors">
                {product.nama}
              </h3>

              {/* Rating */}
              {product.jumlahUlasan > 0 ? (
                <div className="flex items-center gap-1 sm:gap-1.5 mt-1 sm:mt-1.5">
                  <div className="flex items-center text-amber-500">
                    <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400 stroke-amber-500" />
                  </div>
                  <span className="text-[11px] sm:text-xs font-semibold text-plum-900">
                    {product.rating.toFixed(1)}
                  </span>
                  <span className="text-[11px] sm:text-xs text-plum-800/60">
                    ({product.jumlahUlasan})
                  </span>
                </div>
              ) : <span className="mt-1 sm:mt-1.5 block text-[10px] sm:text-xs text-plum-800/60">Belum ada ulasan</span>}
            </div>

            {/* Harga dan CTA */}
            <div className="pt-1.5 sm:pt-2 border-t border-plum-50 flex items-center justify-between gap-1 sm:gap-2 mt-auto">
              <div className="min-w-0">
                {soldOut ? <span className="mb-1 block text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-rose-600">Habis</span> : null}
                {lowStock ? <span className="mb-1 block text-[9px] sm:text-[10px] font-semibold text-amber-700">Stok tersisa {product.stockQuantity}</span> : null}
                <div className="text-[13px] leading-tight sm:text-lg font-bold text-plum-800 wrap-break-word">
                  {formatRupiah(product.harga)}
                </div>
                {product.hargaAsli && (
                  <div className="text-[10px] sm:text-xs text-plum-800/50 line-through">
                    {formatRupiah(product.hargaAsli)}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={Boolean(soldOut)}
                className={`relative z-20 grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors duration-200 ui-press shadow-xs disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-pastel-pink disabled:hover:text-plum-800 ${
                  justAdded
                    ? "bg-emerald-600 text-white"
                    : "bg-pastel-pink text-plum-800 hover:bg-plum-600 hover:text-white"
                }`}
                aria-label={justAdded ? `Tambah ${product.nama} lagi ke keranjang (sudah ditambahkan)` : `Tambah ${product.nama} ke keranjang`}
                title="Tambah ke Keranjang"
              >
                {justAdded ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
            </div>
          </div>
        </div>
      </article>
  );
}
