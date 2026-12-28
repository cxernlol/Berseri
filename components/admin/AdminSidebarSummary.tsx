import Link from "next/link";
import { loadAdminSidebarSummary } from "@/app/admin/data";

export async function AdminSidebarSummary() {
  let summary;
  try {
    summary = await loadAdminSidebarSummary();
  } catch {
    return <p className="px-3 text-xs text-plum-800/50">Ringkasan operasional tidak tersedia.</p>;
  }

  return (
    <section aria-labelledby="admin-operations-title" className="rounded-2xl border border-plum-100 bg-pastel-bg p-4">
      <h2 id="admin-operations-title" className="text-xs font-bold">Operasional toko</h2>
      <div className="mt-3 space-y-2">
        <Link href="/admin/pesanan" className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-xs text-plum-800/70 transition-colors hover:bg-white hover:text-plum-900">
          <span className="font-semibold text-amber-800">Menunggu konfirmasi</span><span className="font-bold tabular-nums text-amber-900">{summary.pendingOrders}</span>
        </Link>
        <Link href="/admin/produk" className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-xs text-plum-800/70 transition-colors hover:bg-white hover:text-plum-900">
          <span>Stok habis</span><span className="font-bold tabular-nums text-plum-900">{summary.outOfStockProducts}</span>
        </Link>
      </div>
    </section>
  );
}
