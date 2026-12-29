import Link from "next/link";
import { Package } from "lucide-react";
import { PrintOrderButton } from "@/components/auth/PrintOrderButton";
import { getDashboardUser } from "@/lib/auth/dashboard-user";
import { formatRupiah } from "@/lib/utils";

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
  cod: "Bayar di tempat",
  kartu_kredit: "Kartu kredit",
};

function displayCustomization(value: unknown) {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(String).join(", ");
  return "";
}

export default async function PurchaseHistoryPage() {
  const { supabase, user } = await getDashboardUser("/dashboard/pesanan");
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, order_number, status, payment_status, payment_method, subtotal, discount_amount, total_amount, created_at, delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes, order_items(product_name, quantity, unit_price, line_total, customizations, note)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return <section aria-labelledby="purchase-history-heading">
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 id="purchase-history-heading" className="text-3xl font-bold text-plum-900">Riwayat Pesanan</h1>
      <Link href="/dashboard/pengaturan" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-plum-700 hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-plum-600">Pengaturan akun</Link>
    </header>

    {error ? <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-7 text-center text-sm text-amber-900">Riwayat pesanan belum dapat dimuat. Silakan coba lagi nanti.</p> : orders?.length ? (
      <ul className="space-y-4">
        {orders.map((order) => (
          <li key={order.id} data-order-card className="rounded-2xl border border-plum-100 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-plum-100 pb-4">
              <div>
                <p className="font-mono text-sm font-bold text-plum-900">{order.order_number}</p>
                <p className="mt-1 text-xs text-plum-800">{new Date(order.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} WIB</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${order.status === "cancelled" ? "bg-red-100 text-red-900" : order.status === "pending_confirmation" ? "bg-amber-100 text-amber-900" : "bg-pastel-pink text-plum-800"}`}>{orderStatuses[order.status] ?? order.status.replaceAll("_", " ")}</span>
                <PrintOrderButton />
              </div>
            </div>

            <div className="grid gap-5 py-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(220px,1fr)]">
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
                        <p className="mt-1 text-xs text-plum-800/60">{item.quantity} × {formatRupiah(item.unit_price)}</p>
                        {customizations.length ? <dl className="mt-2 space-y-1 text-xs text-plum-800/60">{customizations.map(([label, value]) => <div key={label}><dt className="inline">{label}: </dt><dd className="inline">{value}</dd></div>)}</dl> : null}
                        {item.note ? <p className="mt-2 text-xs text-plum-800/60">Catatan produk: {item.note}</p> : null}
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-plum-900">{formatRupiah(item.line_total)}</span>
                    </li>;
                  })}
                </ul>
              </div>

              <div className="rounded-2xl bg-pastel-bg p-4">
                <h2 className="text-sm font-bold text-plum-900">Pembayaran & pengiriman</h2>
                <dl className="mt-3 space-y-3 text-xs">
                  <div className="flex justify-between gap-3"><dt className="text-plum-800/60">Metode pembayaran</dt><dd className="text-right font-semibold">{paymentMethods[order.payment_method] ?? order.payment_method}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-plum-800/60">Status pembayaran</dt><dd className={`text-right font-semibold ${order.payment_status === "paid" ? "text-emerald-800" : order.payment_status === "failed" ? "text-red-800" : order.payment_status === "unpaid" ? "text-amber-800" : "text-plum-800"}`}>{order.payment_status === "paid" ? "Dibayar" : order.payment_status === "failed" ? "Gagal" : order.payment_status === "refunded" ? "Dikembalikan" : "Belum dibayar"}</dd></div>
                  <div><dt className="text-plum-800/60">Alamat</dt><dd className="mt-1 font-medium">{[order.delivery_address, order.delivery_city, order.delivery_postal_code].filter(Boolean).join(", ") || "Belum ditentukan"}</dd></div>
                  <div><dt className="text-plum-800/60">Estimasi persiapan</dt><dd className="mt-1 font-medium">Pre-order 3–5 hari</dd></div>
                  {order.notes ? <div><dt className="text-plum-800/60">Catatan pesanan</dt><dd className="mt-1 font-medium">{order.notes}</dd></div> : null}
                </dl>
              </div>
            </div>

            <dl className="ml-auto max-w-xs space-y-1 border-t border-plum-100 pt-3 text-xs">
              <div className="flex justify-between gap-4"><dt className="text-plum-800/60">Subtotal</dt><dd>{formatRupiah(order.subtotal)}</dd></div>
              {order.discount_amount > 0 ? <div className="flex justify-between gap-4"><dt className="text-plum-800/60">Diskon</dt><dd>−{formatRupiah(order.discount_amount)}</dd></div> : null}
              <div className="flex justify-between gap-4 pt-1 text-sm font-bold text-plum-900"><dt>Total pembayaran</dt><dd>{formatRupiah(order.total_amount)}</dd></div>
            </dl>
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
  </section>;
}
