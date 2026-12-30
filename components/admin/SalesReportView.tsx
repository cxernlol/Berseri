"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { useLanguage } from "@/components/language/LanguageProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import { jakartaDay, reportPaymentStatus, type ReportFilters } from "@/lib/sales-report-filters";
import type { SalesRow } from "@/lib/sales-report";

const statuses: Record<string, string> = {
  pending_confirmation: "Menunggu konfirmasi", confirmed: "Dikonfirmasi",
  preparing: "Disiapkan", completed: "Selesai", cancelled: "Dibatalkan",
};
const payments: Record<string, string> = { paid: "Dibayar", unpaid: "Belum dibayar", failed: "Gagal", refunded: "Dikembalikan" };

export function SalesReportView({ orders, summary, filters, pageSize }: {
  orders: SalesRow[]; summary: { count: number; paidCount: number; revenue: number };
  filters: ReportFilters; pageSize: number;
}) {
  const router = useRouter();
  const { language } = useLanguage();

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel("admin-sales-report-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        router.refresh();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [router]);
  const params = (page = filters.page) => {
    const query = new URLSearchParams({ payment: filters.payment, page: String(page) });
    if (filters.from) query.set("from", filters.from);
    if (filters.to) query.set("to", filters.to);
    return query;
  };
  const exportParams = params();
  exportParams.set("lang", language);
  const pages = Math.max(1, Math.ceil(summary.count / pageSize));
  const [dateError, setDateError] = useState(() =>
    filters.from && filters.to && filters.to < filters.from
      ? "Tanggal akhir tidak boleh lebih awal dari tanggal awal."
      : ""
  );
  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const from = String(formData.get("from") ?? "");
    const to = String(formData.get("to") ?? "");
    const payment = String(formData.get("payment") ?? "all");
    if (from && to && to < from) {
      setDateError("Tanggal akhir tidak boleh lebih awal dari tanggal awal.");
      return;
    }
    setDateError("");
    const nextParams = new URLSearchParams();
    if (from) nextParams.set("from", from);
    if (to) nextParams.set("to", to);
    if (payment !== "all") nextParams.set("payment", payment);
    const qs = nextParams.toString();
    router.replace(qs ? `/admin/laporan?${qs}` : "/admin/laporan", { scroll: false });
  }
  return <div className="space-y-6">
    <section className="rounded-2xl border border-plum-100 bg-white p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-plum-900">Laporan Penjualan</h2>
        <a href={`/api/admin/sales-export?${exportParams}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-plum-600 px-4 text-xs font-bold text-white hover:bg-plum-700">
          <Download aria-hidden="true" className="h-4 w-4" /> Ekspor Excel (.xlsx)
        </a>
      </div>
      <form onSubmit={applyFilters} className="grid items-end gap-3 sm:grid-cols-4">
        <label className="space-y-1 text-xs font-semibold">Dari Tanggal
          <input type="date" name="from" defaultValue={filters.from} onChange={() => setDateError("")} className="block w-full rounded-xl border border-plum-200 bg-pastel-bg p-2.5" />
        </label>
        <label className="space-y-1 text-xs font-semibold">Sampai Tanggal
          <input type="date" name="to" defaultValue={filters.to} onChange={() => setDateError("")} className="block w-full rounded-xl border border-plum-200 bg-pastel-bg p-2.5" />
        </label>
        <label className="space-y-1 text-xs font-semibold">Status Pembayaran
          <select name="payment" defaultValue={filters.payment} className="block w-full rounded-xl border border-plum-200 bg-pastel-bg p-2.5">
            <option value="all">Semua</option><option value="paid">Dibayar</option>
            <option value="unpaid">Belum dibayar</option><option value="failed">Gagal</option><option value="refunded">Dikembalikan</option>
          </select>
        </label>
        <button className="min-h-10 rounded-xl border border-plum-300 px-4 text-xs font-bold text-plum-800 hover:bg-plum-50">Terapkan filter</button>
        {dateError ? <p role="alert" className="text-xs font-semibold text-red-800 sm:col-span-4">{dateError}</p> : null}
      </form>
    </section>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[
        ["Total Transaksi", summary.count], ["Transaksi Berhasil", summary.paidCount],
        ["Total Omzet (Berhasil)", formatRupiah(summary.revenue)],
        ["Rata-rata Order", formatRupiah(summary.paidCount ? Math.round(summary.revenue / summary.paidCount) : 0)],
      ].map(([label, value]) => <div key={label} className="rounded-2xl border border-plum-100 bg-white p-4">
        <p className="text-xs text-plum-800">{label}</p><p className="mt-1 text-xl font-bold tabular-nums text-plum-900">{value}</p>
      </div>)}
    </div>
    <section className="rounded-2xl border border-plum-100 bg-white p-5 sm:p-6">
      {orders.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs">
        <thead className="uppercase text-plum-800"><tr>{["No. Pesanan", "Tanggal", "Nama Pemesan", "Metode", "Pembayaran", "Status", "Total"].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-plum-100">{orders.map((order) => {
          const payment = reportPaymentStatus(order);
          return <tr key={order.id}>
            <td className="px-3 py-3 font-mono font-bold">{order.orderNumber}</td>
            <td className="px-3 py-3">{jakartaDay(new Date(order.createdAt))}</td>
            <td className="px-3 py-3 font-semibold">{order.customerName}</td>
            <td className="px-3 py-3 uppercase">{order.paymentMethod.replaceAll("_", " ")}</td>
            <td className={`px-3 py-3 font-semibold ${payment === "paid" ? "text-emerald-800" : payment === "failed" ? "text-red-800" : "text-amber-800"}`}>{payments[payment] ?? payment}</td>
            <td className="px-3 py-3">{statuses[order.status] ?? order.status}</td>
            <td className="px-3 py-3 text-right font-bold">{formatRupiah(order.total)}</td>
          </tr>;
        })}</tbody>
      </table></div> : <p className="py-8 text-center text-sm text-plum-800">Tidak ada transaksi pada periode ini.</p>}
      <nav aria-label="Halaman laporan" className="mt-4 flex items-center justify-between gap-3 border-t border-plum-100 pt-4 text-xs font-semibold">
        {filters.page > 1 ? <Link href={`/admin/laporan?${params(filters.page - 1)}`} className="rounded-xl border border-plum-200 px-4 py-2.5">Sebelumnya</Link> : <span />}
        <span>Halaman {filters.page} / {pages}</span>
        {filters.page < pages ? <Link href={`/admin/laporan?${params(filters.page + 1)}`} className="rounded-xl border border-plum-200 px-4 py-2.5">Berikutnya</Link> : <span />}
      </nav>
    </section>
  </div>;
}
