import Link from "next/link";
import { Package } from "lucide-react";
import { PrintOrderButton } from "@/components/auth/PrintOrderButton";
import { PaymentStatusCheckButton } from "@/components/auth/PaymentStatusCheckButton";
import { HistoryStatusFilter } from "@/components/auth/HistoryStatusFilter";
import { RealtimeOrderSync } from "@/components/auth/RealtimeOrderSync";
import { CopyButton } from "@/components/ui/CopyButton";
import { MotionReveal } from "@/components/ui/MotionReveal";
import { getDashboardUser } from "@/lib/auth/dashboard-user";
import { formatRupiah } from "@/lib/utils";

const orderBadgeStyles: Record<string, string> = {
  completed: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-red-100 text-red-900",
  pending_confirmation: "bg-amber-100 text-amber-900",
};

const orderStatuses: Record<string, string> = {
  pending_confirmation: "Menunggu konfirmasi",
  confirmed: "Dikonfirmasi",
  preparing: "Sedang disiapkan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const paymentMethods: Record<string, string> = {
  transfer_bank: "Transfer bank",
  qris: "QRIS",
};

const statusTimelineLabels: Record<string, string> = {
  pending_confirmation: "Pesanan dibuat",
  confirmed: "Pesanan dikonfirmasi",
  preparing: "Pesanan disiapkan",
  completed: "Pesanan selesai",
  cancelled: "Pesanan dibatalkan",
};

function statusTimeline(order: { status: string; created_at: string; status_history?: { status: string; changed_at: string }[] }) {
  const history = [...(order.status_history ?? [])].sort((left, right) =>
    new Date(left.changed_at).getTime() - new Date(right.changed_at).getTime()
  );
  if (!history.length) return [{ status: order.status, changed_at: order.created_at }];
  if (!history.some((entry) => entry.status === order.status)) {
    history.push({ status: order.status, changed_at: new Date().toISOString() });
  }
  return history;
}

function displayCustomization(value: unknown) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(String).join(", ");
  return "";
}

export default async function PurchaseHistoryPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const params = await searchParams;
  const statusFilter = ["active", "completed", "cancelled"].includes(params.status ?? "") ? params.status! : "all";
  const { supabase, user } = await getDashboardUser("/dashboard/pesanan");
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, order_number, status, payment_status, payment_method, subtotal, discount_amount, total_amount, created_at, delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes, status_history:order_status_history(status, changed_at), order_items(product_name, quantity, unit_price, line_total, customizations, note)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  const visibleOrders = orders ?? [];
  const initialCount = visibleOrders.filter((order) =>
    statusFilter === "all"
      ? true
      : statusFilter === "active"
        ? ["pending_confirmation", "confirmed", "preparing"].includes(order.status)
        : statusFilter === "completed"
          ? order.status === "completed"
          : order.status === "cancelled"
  ).length;

  return <section aria-labelledby="purchase-history-heading">
    <RealtimeOrderSync />
    <header className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <h1 id="purchase-history-heading" className="text-2xl font-bold text-plum-900 sm:text-3xl">Riwayat Pesanan</h1>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Link href="/lacak" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-plum-200 bg-white px-3 text-xs font-semibold text-plum-700 hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-plum-600 sm:text-sm">Lacak pesanan</Link>
        <Link href="/dashboard/pengaturan" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-plum-200 bg-white px-3 text-xs font-semibold text-plum-700 hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-plum-600 sm:text-sm">Pengaturan akun</Link>
      </div>
    </header>

    <HistoryStatusFilter initialStatus={statusFilter as "all" | "active" | "completed" | "cancelled"} initialCount={initialCount} />
    {error ? <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-7 text-center text-sm text-amber-900">Riwayat pesanan belum dapat dimuat. Silakan coba lagi nanti.</p> : visibleOrders.length ? (
      <ul className="space-y-4">
        {visibleOrders.map((order) => (
          <li key={order.id} data-order-card data-history-order data-history-order-id={order.id} data-history-status={order.status} hidden={statusFilter === "active" ? !["pending_confirmation", "confirmed", "preparing"].includes(order.status) : statusFilter === "completed" ? order.status !== "completed" : statusFilter === "cancelled" ? order.status !== "cancelled" : false} style={{ contentVisibility: "auto", containIntrinsicSize: "260px" }} className="rounded-2xl border border-plum-100 bg-white p-4 sm:p-6">
            <MotionReveal>
            <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-plum-100 pb-3.5 sm:gap-3 sm:pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2"><p className="font-mono text-xs font-bold text-plum-900 sm:text-sm">{order.order_number}</p><CopyButton value={order.order_number} label="Copy nomor pesanan" successLabel="Disalin" /></div>
                <p className="mt-1 text-xs text-plum-800/75 tabular-nums">
                  {new Date(order.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} WIB
                  {" · "}
                  <span className="font-semibold text-plum-900">{order.order_items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0} item</span>
                  {" · "}
                  <span className="font-bold text-plum-900">{formatRupiah(order.total_amount)}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span data-history-status-badge className={`rounded-full px-3 py-1.5 text-[11px] font-semibold sm:text-xs ${orderBadgeStyles[order.status] ?? "bg-pastel-pink text-plum-800"}`}>{orderStatuses[order.status] ?? order.status.replaceAll("_", " ")}</span>
                <PrintOrderButton />
              </div>
            </div>

            <details className="mt-3">
<summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-2 text-xs font-semibold text-plum-700 hover:bg-plum-50 sm:min-h-9">Lihat detail pesanan</summary>
            <div className="mt-3 grid gap-5 border-t border-plum-100 pt-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(240px,1fr)]">
              <div className="flex flex-col justify-between gap-4">
                <div>
                  <h2 className="mb-2 text-sm font-bold text-plum-900">Detail pembelian</h2>
                  <ul className="divide-y divide-plum-50">
                    {order.order_items?.map((item, index) => {
                      const customizations = Object.entries((item.customizations ?? {}) as Record<string, unknown>)
                        .map(([label, value]) => [label, displayCustomization(value)] as const)
                        .filter(([, value]) => value);
                      return <li key={`${order.id}-${index}`} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-1">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-plum-900">{item.product_name}</p>
                          <p className="mt-1 text-xs text-plum-800/60 tabular-nums">{item.quantity} × {formatRupiah(item.unit_price)}</p>
                          {customizations.length ? <dl className="mt-2 space-y-1 text-xs text-plum-800/60">{customizations.map(([label, value]) => <div key={label}><dt className="inline">{label}: </dt><dd className="inline">{value}</dd></div>)}</dl> : null}
                          {item.note ? <p className="mt-2 text-xs text-plum-800/60">Catatan produk: {item.note}</p> : null}
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-plum-900 tabular-nums">{formatRupiah(item.line_total)}</span>
                      </li>;
                    })}
                  </ul>
                </div>

                <dl className="space-y-1.5 border-t border-plum-100 pt-3 text-xs tabular-nums">
                  <div className="flex justify-between gap-4"><dt className="text-plum-800/60">Subtotal</dt><dd>{formatRupiah(order.subtotal)}</dd></div>
                  {order.discount_amount > 0 ? <div className="flex justify-between gap-4"><dt className="text-plum-800/60">Diskon</dt><dd>−{formatRupiah(order.discount_amount)}</dd></div> : null}
                  <div className="flex justify-between gap-4 pt-1 text-sm font-bold text-plum-900"><dt>Total pembayaran</dt><dd>{formatRupiah(order.total_amount)}</dd></div>
                </dl>
              </div>

              <div className="space-y-4">
                <div className="rounded-xl bg-pastel-bg p-4">
                  <h2 className="text-sm font-bold text-plum-900">Pembayaran & pengiriman</h2>
                  <dl className="mt-3 space-y-2.5 text-xs">
                    <div className="flex justify-between gap-3"><dt className="text-plum-800/60">Metode pembayaran</dt><dd className="text-right font-semibold">{paymentMethods[order.payment_method] ?? order.payment_method}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-plum-800/60">Status pembayaran</dt><dd data-history-payment-status data-status={order.payment_status} className={`text-right font-semibold ${order.payment_status === "paid" ? "text-emerald-800" : order.payment_status === "failed" ? "text-red-800" : order.payment_status === "unpaid" ? "text-amber-800" : "text-plum-800"}`}>{order.payment_status === "paid" ? "Dibayar" : order.payment_status === "failed" ? "Gagal" : order.payment_status === "refunded" ? "Dikembalikan" : "Belum dibayar"}</dd></div>
                    {order.payment_status === "unpaid" ? <div><PaymentStatusCheckButton orderNumber={order.order_number} orderId={order.id} /></div> : null}
                    <div><dt className="text-plum-800/60">Alamat</dt><dd className="mt-0.5 font-medium">{[order.delivery_address, order.delivery_city, order.delivery_postal_code].filter(Boolean).join(", ") || "Belum ditentukan"}</dd></div>
                    <div><dt className="text-plum-800/60">Estimasi persiapan</dt><dd className="mt-0.5 font-medium">Pre-order 3–5 hari</dd></div>
                    {order.notes ? <div><dt className="text-plum-800/60">Catatan pesanan</dt><dd className="mt-0.5 font-medium">{order.notes}</dd></div> : null}
                  </dl>
                </div>

                <div className="rounded-xl bg-pastel-bg p-4">
                  <h2 className="text-sm font-bold text-plum-900">Timeline pesanan</h2>
                  <ol className="mt-3 space-y-2.5">
                    {statusTimeline(order).map((entry, index) => <li key={`${entry.status}-${entry.changed_at}`} className="flex gap-3">
                      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${index === statusTimeline(order).length - 1 ? "bg-plum-600" : "bg-plum-300"}`} />
                      <div><p className="text-xs font-semibold text-plum-900">{statusTimelineLabels[entry.status] ?? entry.status}</p><p className="mt-0.5 text-[10px] text-plum-800/60">{new Date(entry.changed_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} WIB</p></div>
                    </li>)}
                  </ol>
                </div>
              </div>
            </div>
            </details>
            </MotionReveal>
          </li>
        ))}
      </ul>
    ) : (
      <div className="rounded-3xl border border-dashed border-plum-200 bg-white px-5 py-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-pastel-pink text-plum-600"><Package aria-hidden="true" className="h-5 w-5" /></div>
        <h2 className="font-bold text-plum-900">Belum ada pesanan</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-plum-800/70">Pesanan yang kamu buat akan muncul di sini beserta rincian pembelian dan pengirimannya.</p>
        <Link href="/katalog" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-plum-600 hover:text-plum-800">Jelajahi katalog</Link>
      </div>
    )}
    <div data-history-empty hidden className="rounded-3xl border border-dashed border-plum-200 bg-white px-5 py-10 text-center">
      <h2 className="font-bold text-plum-900">Tidak ada pesanan pada filter ini</h2>
      <p className="mt-2 text-sm text-plum-800/70">Pilih filter lain untuk melihat pesanan lainnya.</p>
    </div>
  </section>;
}
