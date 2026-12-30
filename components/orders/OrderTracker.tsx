"use client";

import { useEffect, useState, type FormEvent } from "react";
import { PackageCheck, Search, Truck } from "lucide-react";
import { CopyButton } from "@/components/ui/CopyButton";

type TrackedOrder = {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  trackingNumber: string | null;
  deliveryCity: string | null;
  deliveryDate: string | null;
  deliveryTime: string | null;
  createdAt: string;
  itemCount: number;
  history: { status: string; changed_at: string }[];
};

const orderStatusLabel: Record<string, string> = {
  pending_confirmation: "Menunggu konfirmasi",
  confirmed: "Dikonfirmasi",
  preparing: "Sedang disiapkan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const orderBadgeStyles: Record<string, string> = {
  completed: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-red-100 text-red-900",
  pending_confirmation: "bg-amber-100 text-amber-900",
};

const paymentLabel: Record<string, string> = {
  paid: "Dibayar",
  unpaid: "Belum dibayar",
  failed: "Gagal",
  refunded: "Dikembalikan",
};

const timelineLabels: Record<string, string> = {
  pending_confirmation: "Pesanan dibuat",
  confirmed: "Pesanan dikonfirmasi",
  preparing: "Pesanan disiapkan",
  completed: "Pesanan selesai",
  cancelled: "Pesanan dibatalkan",
};

export function OrderTracker({ initialOrderNumber = "" }: { initialOrderNumber?: string }) {
  const [orderNumberInput, setOrderNumberInput] = useState(initialOrderNumber);
  const [loading, setLoading] = useState(Boolean(initialOrderNumber));
  const [error, setError] = useState("");
  const [result, setResult] = useState<TrackedOrder | null>(null);

  async function lookup(orderNum: string, syncUrl = true) {
    const clean = orderNum.trim().toUpperCase();
    if (!clean) {
      setResult(null);
      if (syncUrl) window.history.replaceState(null, "", "/lacak");
      setError("Masukkan nomor pesanan terlebih dahulu.");
      return;
    }
    if (syncUrl) {
      window.history.replaceState(null, "", `/lacak?orderNumber=${encodeURIComponent(clean)}`);
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as TrackedOrder & { error?: string };
      if (!res.ok) {
        setResult(null);
        setError(data.error || "Pesanan tidak ditemukan.");
        return;
      }
      setResult(data);
    } catch {
      setResult(null);
      setError("Gagal melacak pesanan. Periksa koneksi dan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const clean = initialOrderNumber.trim().toUpperCase();
    if (!clean) return;
    let active = true;
    fetch(`/api/orders/track?orderNumber=${encodeURIComponent(clean)}`)
      .then(async (res) => ({ ok: res.ok, data: (await res.json()) as TrackedOrder & { error?: string } }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setResult(null);
          setError(data.error || "Pesanan tidak ditemukan.");
          return;
        }
        setResult(data);
        setError("");
      })
      .catch(() => {
        if (!active) return;
        setResult(null);
        setError("Gagal melacak pesanan. Periksa koneksi dan coba lagi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [initialOrderNumber]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookup(orderNumberInput);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold text-plum-900">Lacak Pesanan & Pengiriman</h1>
        <p className="text-xs text-plum-800/70">
          Tempel nomor pesanan (contoh: <span className="font-mono font-semibold">KB-20261231-...</span>) atau nomor resi kurir untuk melihat status pengiriman.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-plum-100 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-plum-500" />
            <input
              type="text"
              value={orderNumberInput}
              onChange={(event) => setOrderNumberInput(event.target.value)}
              placeholder="Masukkan nomor pesanan atau resi..."
              aria-label="Nomor pesanan atau nomor resi"
              className="min-h-11 w-full rounded-xl border border-plum-200 bg-pastel-bg pl-10 pr-4 font-mono text-xs text-plum-900 placeholder:font-sans focus:border-plum-600 focus:outline-hidden focus:ring-2 focus:ring-plum-500/30"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-plum-600 px-5 text-xs font-bold text-white transition-colors hover:bg-plum-700 disabled:opacity-60"
          >
            {loading ? "Melacak…" : "Lacak Pesanan"}
          </button>
        </div>
        {error ? (
          <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
            {error}
          </p>
        ) : null}
      </form>

      {result ? (
        <section aria-label="Hasil pelacakan pesanan" className="space-y-5 rounded-2xl border border-plum-100 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-plum-100 pb-4">
            <div>
              <p className="font-mono text-sm font-bold text-plum-900">{result.orderNumber}</p>
              <p className="mt-1 text-xs text-plum-800/75 tabular-nums">
                Dibuat {new Date(result.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} WIB · {result.itemCount} item
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${orderBadgeStyles[result.status] ?? "bg-pastel-pink text-plum-800"}`}>
                {orderStatusLabel[result.status] ?? result.status}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${result.paymentStatus === "paid" ? "bg-emerald-50 text-emerald-800" : result.paymentStatus === "failed" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-800"}`}>
                {paymentLabel[result.paymentStatus] ?? result.paymentStatus}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-plum-100 bg-pastel-bg p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-plum-900">
              <Truck aria-hidden="true" className="h-4 w-4 text-plum-700" />
              <span>Informasi Pengiriman</span>
            </div>
            <dl className="grid gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-plum-800/60">Nomor Resi / Tracking</dt>
                <dd className="mt-1 flex items-center gap-2 font-mono font-bold text-plum-950">
                  {result.trackingNumber ? (
                    <>
                      <span>{result.trackingNumber}</span>
                      <CopyButton value={result.trackingNumber} label="Salin resi" successLabel="Disalin" />
                    </>
                  ) : (
                    <span className="font-sans font-medium text-plum-800/70">Belum tersedia (sedang disiapkan)</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-plum-800/60">Tujuan & Jadwal</dt>
                <dd className="mt-1 font-medium text-plum-900">
                  {result.deliveryCity || "Area pengiriman"}
                  {result.deliveryDate ? ` · ${result.deliveryDate}` : ""}
                  {result.deliveryTime ? ` (${result.deliveryTime})` : ""}
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold text-plum-900">
              <PackageCheck aria-hidden="true" className="h-4 w-4 text-plum-700" />
              <span>Timeline Pesanan</span>
            </div>
            <ol className="space-y-3">
              {result.history.map((entry, index) => (
                <li key={`${entry.status}-${entry.changed_at}`} className="flex gap-3">
                  <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${index === result.history.length - 1 ? "bg-plum-600" : "bg-plum-300"}`} />
                  <div>
                    <p className="text-xs font-semibold text-plum-900">{timelineLabels[entry.status] ?? entry.status}</p>
                    <p className="mt-0.5 text-[11px] text-plum-800/60 tabular-nums">
                      {new Date(entry.changed_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} WIB
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}
    </div>
  );
}
