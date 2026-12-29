"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import type { AdminOrder } from "@/components/admin/AdminWorkspace";
import { useLanguage } from "@/components/language/LanguageProvider";
import { formatRupiah } from "@/lib/utils";

const orderStatusDisplay: Record<string, { label: string; className: string }> = {
  pending_confirmation: { label: "Menunggu konfirmasi", className: "bg-amber-100 text-amber-900" },
  confirmed: { label: "Dikonfirmasi", className: "bg-emerald-100 text-emerald-900" },
  preparing: { label: "Disiapkan", className: "bg-sky-100 text-sky-900" },
  completed: { label: "Selesai", className: "bg-emerald-100 text-emerald-900" },
  cancelled: { label: "Dibatalkan", className: "bg-red-100 text-red-900" },
  failed: { label: "Gagal", className: "bg-red-100 text-red-900" },
};

function reportPaymentStatus(order: AdminOrder) {
  return order.status === "cancelled" && order.paymentStatus === "unpaid" ? "failed" : order.paymentStatus;
}

function csvCell(value: string | number) {
  const s = String(value).replace(/"/g, '""');
  return /[",\n]/.test(s) ? `"${s}"` : s;
}

export function SalesReportView({ orders }: { orders: AdminOrder[] }) {
  const { language } = useLanguage();
  const dateLocale = language === "en" ? "en-US" : "id-ID";
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "unpaid" | "failed">("all");

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const day = o.createdAt.slice(0, 10);
      if (fromDate && day < fromDate) return false;
      if (toDate && day > toDate) return false;
      if (paymentFilter !== "all" && o.paymentStatus !== paymentFilter) return false;
      return true;
    });
  }, [orders, fromDate, toDate, paymentFilter]);

  const paidOrders = useMemo(
    () => filtered.filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled"),
    [filtered]
  );
  const totalRevenue = useMemo(() => paidOrders.reduce((sum, o) => sum + o.total, 0), [paidOrders]);
  const avgOrder = paidOrders.length ? Math.round(totalRevenue / paidOrders.length) : 0;

  const exportExcel = () => {
    const header = language === "en"
      ? ["Order No.", "Date", "Customer Name", "Payment Method", "Payment Status", "Order Status", "Total (IDR)"]
      : ["No Pesanan", "Tanggal", "Nama Pemesan", "Metode Bayar", "Status Bayar", "Status Pesanan", "Total (IDR)"];
    const rows = filtered.map((o) => [
      o.orderNumber,
      new Date(`${o.createdAt.slice(0, 10)}T00:00:00`).toLocaleDateString(dateLocale),
      o.customerName,
      o.paymentMethod,
      reportPaymentStatus(o),
      orderStatusDisplay[o.status]?.label ?? o.status,
      o.total,
    ]);
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-penjualan-${fromDate || "awal"}-${toDate || "akhir"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-plum-100 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-plum-900">Laporan Penjualan</h2>
            <p className="text-xs text-plum-800/65">Filter transaksi berdasarkan periode dan ekspor ke Excel.</p>
          </div>
          <button
            type="button"
            onClick={exportExcel}
            disabled={filtered.length === 0}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-plum-600 px-4 py-2 text-xs font-bold text-white hover:bg-plum-700 disabled:bg-plum-300 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Ekspor Excel (.csv)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-xs font-semibold text-plum-800 space-y-1 block">
            <span>Dari Tanggal</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-plum-200 bg-pastel-bg px-3 py-2 text-xs text-plum-900"
            />
          </label>
          <label className="text-xs font-semibold text-plum-800 space-y-1 block">
            <span>Sampai Tanggal</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-plum-200 bg-pastel-bg px-3 py-2 text-xs text-plum-900"
            />
          </label>
          <label className="text-xs font-semibold text-plum-800 space-y-1 block">
            <span>Status Pembayaran</span>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as "all" | "paid" | "unpaid" | "failed")}
              className="w-full rounded-xl border border-plum-200 bg-pastel-bg px-3 py-2 text-xs text-plum-900"
            >
              <option value="all">Semua</option>
              <option value="paid">Lunas (Paid)</option>
              <option value="unpaid">Belum Bayar (Unpaid)</option>
              <option value="failed">Gagal</option>
            </select>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-plum-100 bg-white p-4">
          <p className="text-xs text-plum-800/60">Total Transaksi</p>
          <p className="mt-1 text-xl font-extrabold text-plum-900 tabular-nums">{filtered.length}</p>
        </div>
        <div className="rounded-2xl border border-plum-100 bg-white p-4">
          <p className="text-xs text-plum-800/60">Transaksi Berhasil</p>
          <p className="mt-1 text-xl font-extrabold text-emerald-700 tabular-nums">{paidOrders.length}</p>
        </div>
        <div className="rounded-2xl border border-plum-100 bg-white p-4">
          <p className="text-xs text-plum-800/60">Total Omzet (Berhasil)</p>
          <p className="mt-1 text-xl font-extrabold text-plum-900 tabular-nums">{formatRupiah(totalRevenue)}</p>
        </div>
        <div className="rounded-2xl border border-plum-100 bg-white p-4">
          <p className="text-xs text-plum-800/60">Rata-rata Order</p>
          <p className="mt-1 text-xl font-extrabold text-plum-900 tabular-nums">{formatRupiah(avgOrder)}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-plum-100 bg-white p-5 sm:p-6 overflow-x-auto">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-plum-800/60">Tidak ada transaksi pada periode ini.</p>
        ) : (
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="text-[10px] uppercase tracking-wide text-plum-800/50">
              <tr>
                <th className="px-3 py-2.5">No. Pesanan</th>
                <th className="px-3 py-2.5">Tanggal</th>
                <th className="px-3 py-2.5">Nama Pemesan</th>
                <th className="px-3 py-2.5">Metode</th>
                <th className="px-3 py-2.5">Pembayaran</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-plum-50">
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td className="px-3 py-2.5 font-mono font-bold text-plum-900">{o.orderNumber}</td>
                  <td className="px-3 py-2.5 text-plum-800/80">{new Date(`${o.createdAt.slice(0, 10)}T00:00:00`).toLocaleDateString(dateLocale)}</td>
                  <td className="px-3 py-2.5 font-semibold text-plum-900">{o.customerName}</td>
                  <td className="px-3 py-2.5 uppercase text-plum-800/80">{o.paymentMethod.replace("_", " ")}</td>
                  <td className="px-3 py-2.5">
                    <span className={`font-semibold ${reportPaymentStatus(o) === "paid" ? "text-emerald-800" : reportPaymentStatus(o) === "failed" ? "text-red-800" : reportPaymentStatus(o) === "unpaid" ? "text-amber-800" : "text-slate-700"}`}>
                      {{ paid: "Dibayar", unpaid: "Belum dibayar", failed: "Gagal", refunded: "Dikembalikan" }[reportPaymentStatus(o)]}
                    </span>
                  </td>
                  <td className="px-3 py-2.5"><span className={`inline-flex rounded-full px-2.5 py-1 font-semibold ${orderStatusDisplay[o.status]?.className ?? "bg-slate-100 text-slate-800"}`}>{orderStatusDisplay[o.status]?.label ?? o.status}</span></td>
                  <td className="px-3 py-2.5 text-right font-bold text-plum-900 tabular-nums">
                    {formatRupiah(o.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
