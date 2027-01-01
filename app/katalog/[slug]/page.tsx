import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { getAllProducts } from "@/lib/products-server";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import { ProductCard } from "@/components/product/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const allProducts = await getAllProducts();
  const product = allProducts.find((item) => item.slug === slug) ?? null;

  if (!product) {
    return {
      title: "Produk Tidak Ditemukan",
    };
  }

  const url = `/katalog/${product.slug}`;
  const image = absoluteUrl(product.gambar);

  return {
    title: product.nama,
    description: product.deskripsi,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      url,
      title: product.nama,
      description: product.deskripsi,
      images: [{ url: image, alt: product.nama }],
    },
    twitter: {
      card: "summary_large_image",
      title: product.nama,
      description: product.deskripsi,
      images: [image],
    },
  };
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <><Navbar /><Suspense fallback={<main className="flex-1 py-20 text-center text-sm text-plum-700">Memuat produk...</main>}><ProductDetailContent params={params} /></Suspense><Footer /></>;
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const allProducts = await getAllProducts();
  const product = allProducts.find((item) => item.slug === slug) ?? null;

  if (!product) {
    notFound();
  }

  const relatedProducts = allProducts
    .filter((p) => p.slug !== product.slug)
    .slice(0, 4);

  const productUrl = absoluteUrl(`/katalog/${product.slug}`);
  const isOutOfStock = product.stockTracked === true && (product.stockQuantity ?? 0) <= 0;
  const hasRating = product.jumlahUlasan > 0 && product.rating > 0;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nama,
    description: product.deskripsi,
    image: [absoluteUrl(product.gambar)],
    sku: product.slug,
    category: product.kategori[0],
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "IDR",
      price: product.harga,
      availability: isOutOfStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: SITE_NAME },
    },
    ...(hasRating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.jumlahUlasan,
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Katalog", item: `${SITE_URL}/katalog` },
      { "@type": "ListItem", position: 3, name: product.nama, item: productUrl },
    ],
  };

  return (
      <main className="flex-1 py-8 bg-pastel-bg">
        <JsonLd data={[productJsonLd, breadcrumbJsonLd]} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Breadcrumb / Back button */}
          <div>
            <Link
              href="/katalog"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-plum-800 hover:text-plum-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Katalog</span>
            </Link>
          </div>

          {/* Product Detail Interactive Client */}
          <ProductDetailClient product={product} />

          {/* Produk Lainnya Section */}
          <section className="pt-12 border-t border-plum-100 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-plum-600">
                  Rekomendasi
                </span>
                <h3 className="text-2xl font-extrabold text-plum-900 mt-1">
                  Produk Lainnya
                </h3>
              </div>
              <Link
                href="/katalog"
                className="text-xs sm:text-sm font-bold text-plum-700 hover:text-plum-900"
              >
                Lihat Semua
              </Link>
            </div>

            <div
              role="region"
              aria-label="Produk lainnya"
              className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4"
            >
              {relatedProducts.map((p) => (
                <div key={p.id} className="w-[68vw] max-w-[260px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <ProductCard product={p} imageSizes="(max-width: 640px) 72vw, (max-width: 1024px) 50vw, 25vw" />
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
  );
}
