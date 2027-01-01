"use client";

import { useEffect, useState } from "react";

type StatusFilter = "all" | "active" | "completed" | "cancelled";

export function HistoryStatusFilter({ initialStatus, initialCount }: { initialStatus: StatusFilter; initialCount: number }) {
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [count, setCount] = useState(initialCount);

  function applyDOM(statusValue: StatusFilter) {
    let visible = 0;
    document.querySelectorAll<HTMLElement>("[data-history-order]").forEach((element) => {
      const orderStatus = element.dataset.historyStatus ?? "";
      const matches = statusValue === "all"
        || (statusValue === "active" && ["pending_confirmation", "confirmed", "preparing"].includes(orderStatus))
        || (statusValue === "completed" && orderStatus === "completed")
        || (statusValue === "cancelled" && orderStatus === "cancelled");
      element.hidden = !matches;
      if (matches) visible += 1;
    });
    const empty = document.querySelector<HTMLElement>("[data-history-empty]");
    if (empty) empty.hidden = visible > 0 || !document.querySelector("[data-history-order]");
    return visible;
  }

  function apply(statusValue: StatusFilter, updateCount = false) {
    const visible = applyDOM(statusValue);
    if (updateCount) setCount(visible);
  }

  useEffect(() => { applyDOM(status); }, [status]);

  useEffect(() => {
    const sync = (event: Event) => {
      const row = (event as CustomEvent<{ id?: string; status?: string; payment_status?: string }>).detail;
      if (!row?.id || !row.status) return;
      const card = document.querySelector<HTMLElement>(`[data-history-order-id="${row.id}"]`);
      if (card) {
        card.dataset.historyStatus = row.status;
        if (row.payment_status) card.dataset.historyPaymentStatus = row.payment_status;
        setCount(applyDOM(status));
        const paymentBadge = card.querySelector<HTMLElement>("[data-history-payment-status]");
        if (paymentBadge && row.payment_status) {
          paymentBadge.dataset.status = row.payment_status;
          paymentBadge.textContent = row.payment_status === "paid" ? "Dibayar" : row.payment_status === "failed" ? "Gagal" : row.payment_status === "refunded" ? "Dikembalikan" : "Belum dibayar";
          paymentBadge.className = `text-right font-semibold ${row.payment_status === "paid" ? "text-emerald-800" : row.payment_status === "failed" ? "text-red-800" : row.payment_status === "unpaid" ? "text-amber-800" : "text-plum-800"}`;
        }
        const statusBadge = card.querySelector<HTMLElement>("[data-history-status-badge]");
        if (statusBadge && row.status) {
          statusBadge.textContent = row.status === "pending_confirmation" ? "Menunggu konfirmasi"
            : row.status === "confirmed" ? "Dikonfirmasi"
            : row.status === "preparing" ? "Sedang disiapkan"
            : row.status === "completed" ? "Selesai"
            : row.status === "cancelled" ? "Dibatalkan"
            : row.status.replaceAll("_", " ");
          statusBadge.className = `rounded-full px-3 py-1.5 text-[11px] font-semibold sm:text-xs ${row.status === "completed" ? "bg-emerald-100 text-emerald-900" : row.status === "cancelled" ? "bg-red-100 text-red-900" : row.status === "pending_confirmation" ? "bg-amber-100 text-amber-900" : "bg-pastel-pink text-plum-800"}`;
        }
      }
    };
    window.addEventListener("berseri-order-change", sync);
    return () => window.removeEventListener("berseri-order-change", sync);
  }, [status]);

  function change(value: StatusFilter) {
    setStatus(value);
    apply(value, true);
    const url = value === "all" ? "/dashboard/pesanan" : `/dashboard/pesanan?status=${value}`;
    window.history.replaceState(null, "", url);
  }

  return <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl border border-plum-100 bg-white px-3 py-2.5 sm:mb-5 sm:border-0 sm:bg-transparent sm:p-0">
    <label htmlFor="history-status" className="shrink-0 text-xs font-semibold text-plum-800">Tampilkan</label>
    <select id="history-status" value={status} onChange={(event) => change(event.target.value as StatusFilter)} className="min-h-11 min-w-0 flex-1 rounded-xl border border-plum-200 bg-white px-3 text-base focus:outline-hidden focus:ring-2 focus:ring-plum-500/30 focus:border-plum-600 sm:min-h-10 sm:flex-none sm:text-xs">
      <option value="all">Semua pesanan</option>
      <option value="active">Sedang diproses</option>
      <option value="completed">Selesai</option>
      <option value="cancelled">Dibatalkan</option>
    </select>
    <span className="w-full text-[11px] font-semibold text-plum-800/70 sm:w-auto sm:text-xs">{count} pesanan ditampilkan</span>
  </div>;
}
