import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/common/Navbar";
import { HeroSlider } from "@/components/common/HeroSlider";
import { Footer } from "@/components/common/Footer";
import { ProductCard } from "@/components/product/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllCategories } from "@/lib/products";
import { getAllProducts } from "@/lib/products-server";
import { getSiteContent } from "@/lib/site-content-server";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, STORE_CONTACT } from "@/lib/site";
import { connection } from "next/server";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "/",
    title: "Kembang Berseri | Buket Bunga Bandung",
    description: SITE_DESCRIPTION,
  },
};

const storeJsonLd = {
  "@context": "https://schema.org",
  "@type": "Florist",
  "@id": `${SITE_URL}/#store`,
  name: SITE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/opengraph-image`,
  logo: `${SITE_URL}/icon.png`,
  description: SITE_DESCRIPTION,
  telephone: STORE_CONTACT.phoneLabel,
  priceRange: "Rp",
  currenciesAccepted: "IDR",
  paymentAccepted: "QRIS, Transfer Bank",
  address: {
    "@type": "PostalAddress",
    addressLocality: STORE_CONTACT.addressLocality,
    addressRegion: STORE_CONTACT.addressRegion,
    addressCountry: STORE_CONTACT.addressCountry,
  },
  areaServed: {
    "@type": "City",
    name: "Bandung",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: STORE_CONTACT.openingDays,
      opens: STORE_CONTACT.opens,
      closes: STORE_CONTACT.closes,
    },
  ],
  sameAs: [STORE_CONTACT.instagramUrl],
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "id-ID",
  publisher: { "@id": `${SITE_URL}/#store` },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={[storeJsonLd, websiteJsonLd]} />
      <Navbar transparent />

      <main className="flex-1">
        {/* HERO SECTION */}
        <Suspense fallback={<HeroSlider />}>
          <HomeHero />
        </Suspense>

        {/* KATALOG PRODUK */}
        <Suspense fallback={<section id="katalog" className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-plum-700">Memuat katalog bunga...</section>}>
          <HomeCatalog />
        </Suspense>
      </main>

      <Footer />
    </>
  );
}

async function HomeHero() {
  await connection();
  const content = await getSiteContent();
  return <HeroSlider slides={content.heroSlides} />;
}

async function HomeCatalog() {
  await connection();
  const products = await getAllProducts();
  const categories = getAllCategories();

  return (
    <section id="katalog" className="py-10 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-plum-900 mt-1">
              Katalog Bunga Pilihan
            </h2>
            <p className="text-sm text-plum-800/70 mt-1">
              Rangkaian buket bunga segar terbaik untuk setiap momen spesialmu
            </p>
          </div>

          <Link
            href="/katalog"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-plum-700 hover:text-plum-900 group"
          >
            <span>Lihat Semua Katalog</span>
          </Link>
        </div>

        {/* Kategori Momen Pilihan */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 sm:mb-8 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href="/katalog"
            className="shrink-0 px-4 py-2 rounded-full text-xs font-semibold bg-plum-900 text-white shadow-xs"
          >
            Semua Momen
          </Link>
          {categories.map((kat) => (
            <Link
              key={kat}
              href={`/katalog?kategori=${encodeURIComponent(kat)}`}
              className="shrink-0 px-4 py-2 rounded-full text-xs font-semibold bg-pastel-pink/80 text-plum-800 hover:bg-pastel-rose border border-plum-100 transition-colors"
            >
              {kat}
            </Link>
          ))}
        </div>

      <p className="mb-3 text-[11px] font-medium text-plum-800/60 sm:hidden">
        Geser kartu ke kiri untuk melihat buket lainnya →
      </p>

      {/* Katalog Produk: geser horizontal di ponsel, grid di layar lebih besar */}
      <div
        role="region"
        aria-label="Daftar produk pilihan"
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 xl:grid-cols-4"
      >
        {products.map((product) => (
          <div key={product.id} className="w-[72vw] max-w-[280px] shrink-0 snap-start sm:w-auto sm:max-w-none">
            <ProductCard product={product} imageSizes="(max-width: 640px) 72vw, (max-width: 1024px) 50vw, 25vw" />
          </div>
        ))}
      </div>

      {/* CTA Ke Halaman Katalog Penuh */}
      <div className="mt-14 text-center">
        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-plum-900 hover:bg-plum-800 text-white font-medium text-xs sm:text-sm tracking-wider uppercase transition-all duration-200 ui-press shadow-md"
        >
          <span>Jelajahi Seluruh Katalog Bunga</span>
        </Link>
      </div>
    </section>
  );
}
