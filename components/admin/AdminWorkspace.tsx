"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Boxes, Check, ClipboardList, Edit3, Package, Plus, UsersRound, X } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { formatRupiah } from "@/lib/utils";
import type { ProductCategory } from "@/types";
import {
  saveProduct,
  setProductActive,
  updateOrderStatus,
  updatePaymentStatus,
  type ProductInput,
} from "@/app/admin/actions";

export type AdminProduct = ProductInput & { isActive: boolean };
export type AdminOrder = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: "unpaid" | "paid" | "refunded";
  paymentMethod: string;
  total: number;
  createdAt: string;
  deliveryAddress: string | null;
  deliveryCity: string | null;
  deliveryPostalCode: string | null;
  deliveryDate: string | null;
  deliveryTime: string | null;
  notes: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  items: { name: string; quantity: number; lineTotal: number }[];
};
export type AdminCustomer = {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  createdAt: string;
  orderCount: number;
};

const categories: ProductCategory[] = ["Anniversary", "Ulang Tahun", "Wisuda", "Pernikahan", "Bela Sungkawa", "Ucapan"];
const blankProduct: ProductInput = {
  slug: "", nama: "", kategori: [], harga: 0, hargaAsli: null, label: null,
  gambar: "", deskripsi: "", maknaBunga: "", isiPaket: [], pilihanKustomisasi: [], stockQuantity: 0, stockTracked: true,
};
const orderStatusLabel: Record<string, string> = {
  pending_confirmation: "Menunggu konfirmasi",
  confirmed: "Dikonfirmasi",
  preparing: "Disiapkan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};
const nextOrderStatuses: Record<string, string[]> = {
  pending_confirmation: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function AdminWorkspace({ products, orders, customers, orderCount, activeProductCount, customerCount, adminCount, loginCount }: {
  products: AdminProduct[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  orderCount: number;
  activeProductCount: number;
  customerCount: number;
  adminCount: number;
  loginCount: number;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [productDraft, setProductDraft] = useState<ProductInput | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!productDraft) return;
    setSaving(true);
    const result = await saveProduct(productDraft);
    setSaving(false);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setProductDraft(null);
      router.refresh();
    }
  }

  async function changeOrderStatus(orderId: string, status: string) {
    setBusyId(orderId);
    const result = await updateOrderStatus(orderId, status);
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) router.refresh();
  }

  async function changePaymentStatus(orderId: string, status: "unpaid" | "paid") {
    setBusyId(orderId);
    const result = await updatePaymentStatus(orderId, status);
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) router.refresh();
  }

  async function toggleProduct(product: AdminProduct) {
    setBusyId(product.id ?? "");
    const result = await setProductActive(product.id ?? "", !product.isActive);
    setBusyId(null);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) router.refresh();
  }

  const pendingOrders = orders.filter((order) => order.status === "pending_confirmation").length;

  return (
    <>
      <section id="ringkasan" aria-labelledby="overview-title">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div><h2 id="overview-title" className="text-lg font-bold">Ikhtisar toko</h2><p className="mt-1 text-xs text-plum-800/55">Angka langsung dari database Supabase.</p></div>
          <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-[10px] font-bold text-emerald-800">Data tersinkron</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Metric title="Pesanan" value={orderCount} note={`${pendingOrders} terbaru menunggu konfirmasi`} icon={ClipboardList} />
          <Metric title="Produk aktif" value={activeProductCount} note={`${products.length - activeProductCount} nonaktif dalam daftar`} icon={Package} />
          <Metric title="Pelanggan" value={customerCount} note="Tercatat dari pesanan" icon={UsersRound} />
          <Metric title="Login tercatat" value={loginCount} note="Semua metode sign-in" icon={Boxes} />
          <Metric title="Admin" value={adminCount} note="Email di daftar akses" icon={UsersRound} />
        </div>
      </section>

      <section id="pesanan" aria-labelledby="orders-title" className="mt-7 rounded-2xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><h2 id="orders-title" className="text-lg font-bold">Pesanan</h2><p className="mt-1 text-xs text-plum-800/55">Nomor pesanan menjadi referensi transaksi. Pembayaran tetap manual.</p></div><span className="text-xs text-plum-800/55">Menampilkan hingga 100 pesanan terbaru</span></div>
        {orders.length === 0 ? <EmptyState text="Belum ada pesanan tersimpan." /> : (
          <div className="space-y-3">
            {orders.map((order) => (
              <article key={order.id} className="rounded-xl border border-plum-100 p-4">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="font-mono text-sm font-bold">{order.orderNumber}</h3><span className="rounded-full bg-plum-50 px-2.5 py-1 text-[10px] font-semibold text-plum-700">{orderStatusLabel[order.status] ?? order.status}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${order.paymentStatus === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{order.paymentStatus === "paid" ? "Dibayar" : "Belum dibayar"}</span></div>
                    <p className="mt-2 text-xs text-plum-800/65">{order.customerName} · {order.customerPhone}{order.customerEmail ? ` · ${order.customerEmail}` : ""}</p>
                    <p className="mt-1 text-xs text-plum-800/55">{new Date(order.createdAt).toLocaleString("id-ID")} · {order.paymentMethod}</p>
                    <ul className="mt-3 space-y-1 text-xs text-plum-800/70">{order.items.map((item, index) => <li key={`${order.id}-${index}`} className="flex flex-wrap justify-between gap-x-4"><span>{item.name} × {item.quantity}</span><span>{formatRupiah(item.lineTotal)}</span></li>)}</ul>
                    {(order.deliveryAddress || order.deliveryDate || order.notes) ? <dl className="mt-3 grid gap-2 rounded-lg bg-pastel-bg p-3 text-xs sm:grid-cols-2"><div><dt className="font-semibold text-plum-800/55">Alamat kirim</dt><dd className="mt-0.5">{[order.deliveryAddress, order.deliveryCity, order.deliveryPostalCode].filter(Boolean).join(", ") || "Konfirmasi melalui WhatsApp"}</dd></div><div><dt className="font-semibold text-plum-800/55">Jadwal kirim</dt><dd className="mt-0.5">{[order.deliveryDate, order.deliveryTime].filter(Boolean).join(" · ") || "Belum ditentukan"}</dd></div>{order.notes ? <div className="sm:col-span-2"><dt className="font-semibold text-plum-800/55">Catatan</dt><dd className="mt-0.5">{order.notes}</dd></div> : null}</dl> : null}
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center xl:flex-col xl:items-end">
                    <p className="text-sm font-bold text-plum-900">{formatRupiah(order.total)}</p>
                    {nextOrderStatuses[order.status]?.length ? <label className="text-[10px] font-semibold text-plum-800/60">Ubah status
                      <select className="mt-1 block min-h-10 w-full rounded-lg border border-plum-200 bg-white px-2 text-xs text-plum-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600" value="" disabled={busyId === order.id} onChange={(event) => { if (event.target.value) void changeOrderStatus(order.id, event.target.value); }}>
                        <option value="" disabled>Pilih status</option>{nextOrderStatuses[order.status].map((status) => <option key={status} value={status}>{orderStatusLabel[status]}</option>)}
                      </select>
                    </label> : null}
                    {order.status !== "cancelled" && order.status !== "completed" ? <button type="button" disabled={busyId === order.id} onClick={() => void changePaymentStatus(order.id, order.paymentStatus === "paid" ? "unpaid" : "paid")} className="min-h-10 cursor-pointer rounded-full border border-plum-200 px-3 py-2 text-[10px] font-bold text-plum-700 hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600 disabled:opacity-50">Tandai {order.paymentStatus === "paid" ? "belum dibayar" : "dibayar"}</button> : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="produk" aria-labelledby="products-title" className="mt-5 rounded-2xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><h2 id="products-title" className="text-lg font-bold">Produk dan stok</h2><p className="mt-1 text-xs text-plum-800/55">Perubahan produk dan stok akan tampil di halaman utama dan katalog.</p></div><button type="button" onClick={() => setProductDraft({ ...blankProduct })} className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-plum-600 px-4 py-2 text-xs font-bold text-white hover:bg-plum-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600"><Plus aria-hidden="true" className="h-4 w-4" />Tambah produk</button></div>

        {productDraft ? <form onSubmit={submitProduct} className="mb-6 rounded-2xl border border-plum-200 bg-pastel-bg p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3"><h3 className="font-bold">{productDraft.id ? "Edit produk" : "Produk baru"}</h3><button type="button" onClick={() => setProductDraft(null)} className="cursor-pointer rounded-full p-2 text-plum-700 hover:bg-white" aria-label="Tutup form"><X aria-hidden="true" className="h-4 w-4" /></button></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Field label="Nama produk"><input required maxLength={120} className={inputClass} value={productDraft.nama} onChange={(event) => setProductDraft({ ...productDraft, nama: event.target.value })} /></Field>
            <Field label="Slug URL"><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} value={productDraft.slug} onChange={(event) => setProductDraft({ ...productDraft, slug: event.target.value })} placeholder="buket-mawar-merah" /></Field>
            <Field label="URL gambar (images.unsplash.com)"><input required type="url" className={inputClass} value={productDraft.gambar} onChange={(event) => setProductDraft({ ...productDraft, gambar: event.target.value })} /></Field>
            <Field label="Harga jual (Rp)"><input required type="number" min={0} step={1000} className={inputClass} value={productDraft.harga} onChange={(event) => setProductDraft({ ...productDraft, harga: Number(event.target.value) })} /></Field>
            <Field label="Harga awal (opsional)"><input type="number" min={productDraft.harga} step={1000} className={inputClass} value={productDraft.hargaAsli ?? ""} onChange={(event) => setProductDraft({ ...productDraft, hargaAsli: event.target.value ? Number(event.target.value) : null })} /></Field>
            <Field label="Label (opsional)"><input maxLength={80} className={inputClass} value={productDraft.label ?? ""} onChange={(event) => setProductDraft({ ...productDraft, label: event.target.value || null })} placeholder="Terlaris" /></Field>
            <Field label="Stok saat ini"><input required type="number" min={0} step={1} className={inputClass} value={productDraft.stockQuantity} onChange={(event) => setProductDraft({ ...productDraft, stockQuantity: Number(event.target.value) })} /></Field>
            <label className="flex min-h-10 items-center gap-2 self-end rounded-xl border border-plum-200 bg-white px-3 py-2 text-xs font-semibold text-plum-800"><input type="checkbox" checked={productDraft.stockTracked} onChange={(event) => setProductDraft({ ...productDraft, stockTracked: event.target.checked })} /> Batasi pembelian sesuai stok</label>
            <fieldset className="text-[11px] font-semibold text-plum-800/75"><legend>Kategori</legend><div className="flex flex-wrap gap-2 pt-2">{categories.map((category) => <label key={category} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-plum-100 bg-white px-2.5 py-1.5 text-[10px] font-semibold"><input type="checkbox" checked={productDraft.kategori.includes(category)} onChange={(event) => setProductDraft({ ...productDraft, kategori: event.target.checked ? [...productDraft.kategori, category] : productDraft.kategori.filter((value) => value !== category) })} />{category}</label>)}</div></fieldset>
            <Field label="Deskripsi"><textarea required maxLength={3000} rows={3} className={inputClass} value={productDraft.deskripsi} onChange={(event) => setProductDraft({ ...productDraft, deskripsi: event.target.value })} /></Field>
            <Field label="Makna bunga"><textarea maxLength={3000} rows={3} className={inputClass} value={productDraft.maknaBunga} onChange={(event) => setProductDraft({ ...productDraft, maknaBunga: event.target.value })} /></Field>
            <Field label="Isi paket (satu per baris)"><textarea rows={3} className={inputClass} value={productDraft.isiPaket.join("\n")} onChange={(event) => setProductDraft({ ...productDraft, isiPaket: event.target.value.split("\n") })} /></Field>
            <Field label="Opsi kustomisasi (satu per baris)"><textarea rows={3} className={inputClass} value={productDraft.pilihanKustomisasi.join("\n")} onChange={(event) => setProductDraft({ ...productDraft, pilihanKustomisasi: event.target.value.split("\n") })} /></Field>
          </div>
          <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setProductDraft(null)} className="min-h-10 cursor-pointer rounded-full border border-plum-200 px-4 py-2 text-xs font-semibold text-plum-700 hover:bg-white">Batal</button><button type="submit" disabled={saving} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-plum-600 px-4 py-2 text-xs font-bold text-white hover:bg-plum-700 disabled:opacity-50">{saving ? "Menyimpan..." : <><Check aria-hidden="true" className="h-4 w-4" />Simpan produk</>}</button></div>
        </form> : null}

        {products.length === 0 ? <EmptyState text="Belum ada produk di database." /> : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-plum-800/50"><tr><th className="px-3 py-3">Produk</th><th className="px-3 py-3">Harga</th><th className="px-3 py-3">Stok</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Aksi</th></tr></thead><tbody className="divide-y divide-plum-50">{products.map((product) => <tr key={product.id} className="align-middle"><td className="px-3 py-3"><p className="font-bold text-plum-900">{product.nama}</p><p className="mt-1 text-[10px] text-plum-800/50">{product.slug}</p></td><td className="px-3 py-3 whitespace-nowrap">{formatRupiah(product.harga)}</td><td className="px-3 py-3">{product.stockTracked ? `${product.stockQuantity} unit` : "Tidak dilacak"}</td><td className="px-3 py-3">{product.isActive ? "Aktif" : "Nonaktif"}</td><td className="px-3 py-3"><div className="flex gap-2"><button type="button" onClick={() => setProductDraft({ ...product })} className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-plum-200 px-3 py-2 font-semibold text-plum-700 hover:bg-plum-50"><Edit3 aria-hidden="true" className="h-3.5 w-3.5" />Edit</button><button type="button" disabled={busyId === product.id} onClick={() => void toggleProduct(product)} className="min-h-9 cursor-pointer rounded-full border border-plum-200 px-3 py-2 font-semibold text-plum-700 hover:bg-plum-50 disabled:opacity-50">{product.isActive ? "Nonaktifkan" : "Aktifkan"}</button></div></td></tr>)}</tbody></table></div>}
      </section>

      <section id="pelanggan" aria-labelledby="customers-title" className="mt-5 rounded-2xl border border-plum-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5"><h2 id="customers-title" className="text-lg font-bold">Pelanggan</h2><p className="mt-1 text-xs text-plum-800/55">Kontak yang tercatat saat pelanggan membuat pesanan.</p></div>
        {customers.length === 0 ? <EmptyState text="Belum ada pelanggan tersimpan." /> : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-xs"><thead className="text-[10px] uppercase tracking-wide text-plum-800/50"><tr><th className="px-3 py-3">Nama</th><th className="px-3 py-3">Telepon</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Pesanan</th></tr></thead><tbody className="divide-y divide-plum-50">{customers.map((customer) => <tr key={customer.id}><td className="px-3 py-3 font-semibold">{customer.name}</td><td className="px-3 py-3">{customer.phone}</td><td className="px-3 py-3">{customer.email ?? "—"}</td><td className="px-3 py-3">{customer.orderCount}</td></tr>)}</tbody></table></div>}
      </section>
    </>
  );
}

const inputClass = "mt-1.5 min-h-10 w-full rounded-xl border border-plum-200 bg-white px-3 py-2 text-xs text-plum-900 outline-none focus:border-plum-500 focus:ring-2 focus:ring-plum-200";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-[11px] font-semibold text-plum-800/75">{label}{children}</label>;
}

function Metric({ title, value, note, icon: Icon }: { title: string; value: number; note: string; icon: typeof Package }) {
  return <article className="rounded-2xl border border-plum-100 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-plum-800/60">{title}</span><Icon aria-hidden="true" className="h-4 w-4 text-plum-500" /></div><p className="mt-3 text-2xl font-bold">{value}</p><p className="mt-1 text-[10px] text-plum-800/50">{note}</p></article>;
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-plum-200 bg-pastel-bg px-4 py-8 text-center text-sm text-plum-800/60">{text}</p>;
}
