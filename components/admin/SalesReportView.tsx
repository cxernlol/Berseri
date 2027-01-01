"use client";

import { useEffect, useState } from "react";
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

type Summary = { count: number; paidCount: number; revenue: number };

export function SalesReportView({ orders: initialOrders, summary: initialSummary, filters: initialFilters, pageSize }: {
  orders: SalesRow[]; summary: Summary; filters: ReportFilters; pageSize: number;
}) {
  const router = useRouter();
  const { language } = useLanguage();
  const [orders, setOrders] = useState(initialOrders);
  const [summary, setSummary] = useState(initialSummary);
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(false);

  async function loadReport(nextFilters: ReportFilters, syncUrl = true) {
    const query = new URLSearchParams({ payment: nextFilters.payment, page: String(nextFilters.page) });
    if (nextFilters.from) query.set("from", nextFilters.from);
    if (nextFilters.to) query.set("to", nextFilters.to);
    if (syncUrl) {
      const qs = query.toString();
      window.history.replaceState(null, "", qs ? `/admin/laporan?${qs}` : "/admin/laporan");
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/sales-report?${query}`);
      if (!res.ok) return;
      const data = (await res.json()) as { orders: SalesRow[]; summary: Summary; filters: ReportFilters };
      setOrders(data.orders);
      setSummary(data.summary);
      setFilters(data.filters);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase.channel("admin-sales-report-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        void loadReport(filters, false);
        router.refresh();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [filters, router]);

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
    const payment = String(formData.get("payment") ?? "all") as ReportFilters["payment"];
    if (from && to && to < from) {
      setDateError("Tanggal akhir tidak boleh lebih awal dari tanggal awal.");
      return;
    }
    setDateError("");
    void loadReport({ from, to, payment, page: 1 });
  }

  return <div className="space-y-4 sm:space-y-6">
    <section className="rounded-2xl border border-plum-100 bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-plum-900">Laporan Penjualan</h2>
          {loading ? <span className="text-xs text-plum-700/70">Memuat…</span> : null}
        </div>
        <a href={`/api/admin/sales-export?${exportParams}`} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-plum-600 px-4 text-xs font-bold text-white hover:bg-plum-700 sm:min-h-10 sm:w-auto">
          <Download aria-hidden="true" className="h-4 w-4" /> Ekspor Excel (.xlsx)
        </a>
      </div>
      <form onSubmit={applyFilters} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
        <label className="min-w-0 space-y-1 text-xs font-semibold">Dari Tanggal
          <input type="date" name="from" defaultValue={filters.from} onChange={() => setDateError("")} className="block min-h-11 w-full min-w-0 rounded-xl border border-plum-200 bg-pastel-bg p-2.5 text-base sm:min-h-0 sm:text-sm" />
        </label>
        <label className="min-w-0 space-y-1 text-xs font-semibold">Sampai Tanggal
          <input type="date" name="to" defaultValue={filters.to} onChange={() => setDateError("")} className="block min-h-11 w-full min-w-0 rounded-xl border border-plum-200 bg-pastel-bg p-2.5 text-base sm:min-h-0 sm:text-sm" />
        </label>
        <label className="col-span-2 space-y-1 text-xs font-semibold sm:col-span-1">Status Pembayaran
          <select name="payment" defaultValue={filters.payment} className="block min-h-11 w-full rounded-xl border border-plum-200 bg-pastel-bg p-2.5 text-base sm:min-h-0 sm:text-sm">
            <option value="all">Semua</option><option value="paid">Dibayar</option>
            <option value="unpaid">Belum dibayar</option><option value="failed">Gagal</option><option value="refunded">Dikembalikan</option>
          </select>
        </label>
        <button type="submit" disabled={loading} className="col-span-2 min-h-11 rounded-xl border border-plum-300 px-4 text-xs font-bold text-plum-800 hover:bg-plum-50 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-10">Terapkan filter</button>
        {dateError ? <p role="alert" className="col-span-2 text-xs font-semibold text-red-800 sm:col-span-4">{dateError}</p> : null}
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
    <section className="rounded-2xl border border-plum-100 bg-white p-4 sm:p-6">
      {orders.length ? <div className="overflow-x-auto"><table className="responsive-admin-table w-full min-w-[680px] text-left text-xs">
        <thead className="uppercase text-plum-800"><tr>{["No. Pesanan", "Tanggal", "Nama Pemesan", "Metode", "Pembayaran", "Status", "Total"].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-plum-100">{orders.map((order) => {
          const payment = reportPaymentStatus(order);
          return <tr key={order.id}>
            <td data-label="No. Pesanan" className="px-3 py-3 font-mono font-bold">{order.orderNumber}</td>
            <td data-label="Tanggal" className="px-3 py-3">{jakartaDay(new Date(order.createdAt))}</td>
            <td data-label="Nama Pemesan" className="px-3 py-3 font-semibold">{order.customerName}</td>
            <td data-label="Metode" className="px-3 py-3 uppercase">{order.paymentMethod.replaceAll("_", " ")}</td>
            <td data-label="Pembayaran" className={`px-3 py-3 font-semibold ${payment === "paid" ? "text-emerald-800" : payment === "failed" ? "text-red-800" : "text-amber-800"}`}>{payments[payment] ?? payment}</td>
            <td data-label="Status" className="px-3 py-3">{statuses[order.status] ?? order.status}</td>
            <td data-label="Total" className="px-3 py-3 text-right font-bold">{formatRupiah(order.total)}</td>
          </tr>;
        })}</tbody>
      </table></div> : <p className="py-8 text-center text-sm text-plum-800">Tidak ada transaksi pada periode ini.</p>}
      <nav aria-label="Halaman laporan" className="mt-4 flex items-center justify-between gap-3 border-t border-plum-100 pt-4 text-xs font-semibold">
        {filters.page > 1 ? <button type="button" onClick={() => void loadReport({ ...filters, page: filters.page - 1 })} className="min-h-11 cursor-pointer rounded-xl border border-plum-200 px-4 py-2.5 hover:bg-plum-50 sm:min-h-0">Sebelumnya</button> : <span />}
        <span className="text-center">Halaman {filters.page} / {pages}</span>
        {filters.page < pages ? <button type="button" onClick={() => void loadReport({ ...filters, page: filters.page + 1 })} className="min-h-11 cursor-pointer rounded-xl border border-plum-200 px-4 py-2.5 hover:bg-plum-50 sm:min-h-0">Berikutnya</button> : <span />}
      </nav>
    </section>
  </div>;
}
