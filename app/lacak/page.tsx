import { Suspense } from "react";
import { Navbar } from "@/components/common/Navbar";
import { Footer } from "@/components/common/Footer";
import { OrderTracker } from "@/components/orders/OrderTracker";

export const metadata = {
  title: "Lacak Pesanan & Pengiriman",
  description: "Lacak status pesanan dan nomor resi pengiriman buket bunga Kembang Berseri.",
};

async function TrackerContent({ searchParams }: { searchParams: Promise<{ orderNumber?: string | string[] }> }) {
  const params = await searchParams;
  const raw = Array.isArray(params.orderNumber) ? params.orderNumber[0] : params.orderNumber;
  const orderNumber = raw?.trim() ?? "";
  return <OrderTracker key={orderNumber} initialOrderNumber={orderNumber} />;
}

export default function TrackOrderPage({ searchParams }: { searchParams: Promise<{ orderNumber?: string | string[] }> }) {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-pastel-bg px-4 py-12 sm:px-6 lg:px-8">
        <Suspense fallback={<div className="py-16 text-center text-xs text-plum-800/70">Memuat halaman pelacakan…</div>}>
          <TrackerContent searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
