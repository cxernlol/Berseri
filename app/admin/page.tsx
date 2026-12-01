import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Boxes, Flower2, LayoutDashboard, Package, ShoppingBag, UsersRound } from "lucide-react";
import { AdminWorkspace, type AdminCustomer, type AdminOrder, type AdminProduct } from "@/components/admin/AdminWorkspace";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { isAdminEmail } from "@/lib/auth/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const navigation = [
  { label: "Ringkasan", href: "#ringkasan", icon: LayoutDashboard },
  { label: "Pesanan", href: "#pesanan", icon: ShoppingBag },
  { label: "Produk", href: "#produk", icon: Package },
  { label: "Pelanggan", href: "#pelanggan", icon: UsersRound },
];

export default function AdminPage() {
  return <Suspense fallback={<div className="p-8 text-sm text-plum-800/70">Memeriksa akses admin...</div>}><AdminPanel /></Suspense>;
}

async function AdminPanel() {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) redirect("/masuk?returnTo=/admin");
  const email = user.email ?? "";
  if (!user.email_confirmed_at || !email || !(await isAdminEmail(email))) {
    return <main className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-2xl font-bold text-plum-900">Akses admin diperlukan</h1><p className="mt-3 text-sm text-plum-800/70">Akun {email || "ini"} belum memiliki akses ke dashboard admin.</p><Link href="/dashboard" className="mt-6 inline-flex rounded-full bg-plum-600 px-5 py-3 text-sm font-bold text-white hover:bg-plum-700">Kembali ke dashboard</Link></main>;
  }

  const db = createSupabaseAdminClient();
  const [productsResult, ordersResult, customersResult, orderCountResult, activeProductCountResult, customerCountResult, customerOrdersResult, adminCountResult, loginCountResult] = await Promise.all([
    db.from("products").select("id, slug, name, categories, price, original_price, label, image_url, description, flower_meaning, package_contents, customization_options, stock_quantity, stock_tracked, is_active, created_at").order("created_at", { ascending: true }).limit(500),
    db.from("orders").select("id, order_number, customer_id, status, payment_status, payment_method, total_amount, created_at, delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes").order("created_at", { ascending: false }).limit(100),
    db.from("customers").select("id, full_name, email, phone, created_at").order("created_at", { ascending: false }).limit(500),
    db.from("orders").select("id", { count: "exact", head: true }),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
    db.from("customers").select("id", { count: "exact", head: true }),
    db.from("customer_order_counts").select("customer_id, order_count"),
    db.from("admin_users").select("email", { count: "exact", head: true }),
    db.from("user_logins").select("id", { count: "exact", head: true }),
  ]);

  const dataError = [productsResult.error, ordersResult.error, customersResult.error, orderCountResult.error, activeProductCountResult.error, customerCountResult.error, customerOrdersResult.error].find(Boolean);
  if (dataError) {
    return <main className="mx-auto max-w-2xl px-4 py-24"><div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950"><h1 className="font-bold">Data toko belum tersedia</h1><p className="mt-2 leading-6">Jalankan migrasi <code>supabase/migrations/20261201120000_store_sync.sql</code> di Supabase SQL Editor, lalu muat ulang dashboard.</p></div></main>;
  }

  const orderRows = ordersResult.data ?? [];
  const customerRows = customersResult.data ?? [];
  const orderIds = orderRows.map((order) => order.id);
  const { data: itemRows, error: itemsError } = orderIds.length
    ? await db.from("order_items").select("id, order_id, product_name, quantity, line_total").in("order_id", orderIds)
    : { data: [], error: null };
  if (itemsError) {
    return <main className="mx-auto max-w-2xl px-4 py-24"><div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950"><h1 className="font-bold">Rincian pesanan belum tersedia</h1><p className="mt-2">Pastikan migrasi Supabase sudah dijalankan.</p></div></main>;
  }

  const customerById = new Map(customerRows.map((customer) => [customer.id, customer]));
  const itemByOrder = new Map<string, { name: string; quantity: number; lineTotal: number }[]>();
  for (const item of itemRows ?? []) {
    const items = itemByOrder.get(item.order_id) ?? [];
    items.push({ name: item.product_name, quantity: item.quantity, lineTotal: item.line_total });
    itemByOrder.set(item.order_id, items);
  }

  const products: AdminProduct[] = (productsResult.data ?? []).map((product) => ({
    id: product.id,
    slug: product.slug,
    nama: product.name,
    kategori: product.categories,
    harga: product.price,
    hargaAsli: product.original_price,
    label: product.label,
    gambar: product.image_url,
    deskripsi: product.description,
    maknaBunga: product.flower_meaning ?? "",
    isiPaket: product.package_contents ?? [],
    pilihanKustomisasi: product.customization_options ?? [],
    stockQuantity: product.stock_quantity,
    stockTracked: product.stock_tracked,
    isActive: product.is_active,
  }));
  const orders: AdminOrder[] = orderRows.map((order) => {
    const customer = customerById.get(order.customer_id ?? "");
    return {
      id: order.id,
      orderNumber: order.order_number,
      status: order.status,
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
      total: order.total_amount,
      createdAt: order.created_at,
      deliveryAddress: order.delivery_address,
      deliveryCity: order.delivery_city,
      deliveryPostalCode: order.delivery_postal_code,
      deliveryDate: order.delivery_date,
      deliveryTime: order.delivery_time,
      notes: order.notes,
      customerName: customer?.full_name ?? "Pelanggan",
      customerEmail: customer?.email ?? null,
      customerPhone: customer?.phone ?? "—",
      items: itemByOrder.get(order.id) ?? [],
    };
  });
  const ordersByCustomer = new Map((customerOrdersResult.data ?? []).map((row) => [row.customer_id, row.order_count]));
  const customers: AdminCustomer[] = customerRows.map((customer) => ({
    id: customer.id,
    name: customer.full_name,
    email: customer.email,
    phone: customer.phone,
    createdAt: customer.created_at,
    orderCount: ordersByCustomer.get(customer.id) ?? 0,
  }));

  return (
    <div className="min-h-screen bg-[#f8f5f3] text-plum-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 border-r border-plum-100 bg-white px-5 py-7 lg:flex lg:flex-col">
          <Link href="/" className="mb-10 flex items-center gap-3 px-2"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-plum-600 text-white"><Flower2 aria-hidden="true" className="h-5 w-5" /></span><span><span className="block font-brand text-2xl leading-6 text-plum-800">Kembang</span><span className="text-[10px] font-bold tracking-[0.25em] text-plum-600">BERSERI ADMIN</span></span></Link>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-plum-800/45">Menu utama</p>
          <nav aria-label="Navigasi admin" className="space-y-1">{navigation.map(({ label, href, icon: Icon }, index) => <a key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${index === 0 ? "bg-plum-50 text-plum-700" : "text-plum-800/65 hover:bg-plum-50 hover:text-plum-700"}`}><Icon aria-hidden="true" className="h-[18px] w-[18px]" />{label}</a>)}</nav>
          <div className="mt-auto rounded-2xl bg-pastel-bg p-4"><p className="text-xs font-bold">Kembang Berseri</p><Link href="/" className="mt-2 inline-flex text-xs font-semibold text-plum-600 hover:text-plum-800">Lihat website <Boxes aria-hidden="true" className="ml-1 h-3.5 w-3.5" /></Link></div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 sm:py-8 lg:px-10">
          <header className="mb-7 flex flex-col gap-5 border-b border-plum-100 pb-6 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold text-plum-800/55">Kembang Berseri <span className="px-1">/</span> Admin</p><h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Dashboard toko</h1><p className="mt-1 text-sm text-plum-800/65">Kelola pesanan, katalog, stok, dan pelanggan.</p></div><div className="flex items-center gap-3"><span className="hidden max-w-52 truncate rounded-full border border-plum-100 bg-white px-4 py-2 text-xs font-medium text-plum-800/65 sm:inline-block">{email}</span><DashboardSignOut /></div></header>
          <nav aria-label="Navigasi admin" className="mb-7 flex gap-2 overflow-x-auto pb-1 lg:hidden">{navigation.map(({ label, href, icon: Icon }) => <a key={href} href={href} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-plum-100 bg-white px-4 py-2.5 text-xs font-semibold text-plum-700"><Icon aria-hidden="true" className="h-4 w-4" />{label}</a>)}</nav>
          <AdminWorkspace products={products} orders={orders} customers={customers} orderCount={orderCountResult.count ?? 0} activeProductCount={activeProductCountResult.count ?? 0} customerCount={customerCountResult.count ?? 0} adminCount={adminCountResult.count ?? 0} loginCount={loginCountResult.count ?? 0} />
          <p className="mt-8 text-center text-[11px] text-plum-800/45">Dashboard admin Kembang Berseri</p>
        </main>
      </div>
    </div>
  );
}
