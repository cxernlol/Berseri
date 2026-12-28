import "server-only";

import { connection } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AdminCustomer, AdminOrder, AdminProduct } from "@/components/admin/AdminWorkspace";

export async function loadAdminProducts(): Promise<AdminProduct[]> {
  const db = createSupabaseAdminClient();
  const { data, error } = await db.from("products")
    .select("id, slug, name, categories, price, original_price, label, image_url, description, flower_meaning, package_contents, customization_options, stock_quantity, stock_tracked, is_active, created_at")
    .order("created_at", { ascending: true }).limit(500);
  if (error) throw error;
  return (data ?? []).map((product) => ({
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
}

export async function loadAdminOrders(limit = 100): Promise<AdminOrder[]> {
  const db = createSupabaseAdminClient();
  const { data: rows, error } = await db.from("orders")
    .select("id, order_number, status, payment_status, payment_method, total_amount, created_at, delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes, customer_name_snapshot, customer_phone_snapshot, customer_email_snapshot, customer:customers(full_name, email, phone), items:order_items(product_name, quantity, line_total)")
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;

  return (rows ?? []).map((order) => {
    const customer = Array.isArray(order.customer) ? order.customer[0] : order.customer;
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
      customerName: order.customer_name_snapshot ?? customer?.full_name ?? "Pelanggan",
      customerEmail: order.customer_email_snapshot ?? customer?.email ?? null,
      customerPhone: order.customer_phone_snapshot ?? customer?.phone ?? "—",
      items: order.items.map((item: { product_name: string; quantity: number; line_total: number }) => ({ name: item.product_name, quantity: item.quantity, lineTotal: item.line_total })),
    };
  });
}

export async function loadAdminCustomers(): Promise<AdminCustomer[]> {
  const db = createSupabaseAdminClient();
  const [customersResult, countsResult, adminsResult] = await Promise.all([
    db.from("customers").select("id, auth_user_id, full_name, email, phone, created_at").order("created_at", { ascending: false }).limit(1000),
    db.from("customer_order_counts").select("customer_id, order_count"),
    db.from("admin_users").select("email, is_primary_admin"),
  ]);
  if (customersResult.error || countsResult.error || adminsResult.error) throw customersResult.error ?? countsResult.error ?? adminsResult.error;
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  const counts = new Map((countsResult.data ?? []).map((row) => [row.customer_id, row.order_count]));
  const customersByUserId = new Map((customersResult.data ?? []).filter((customer) => customer.auth_user_id).map((customer) => [customer.auth_user_id!, customer]));
  const adminsByEmail = new Map((adminsResult.data ?? []).map((admin) => [admin.email.toLowerCase(), admin]));
  return users
    .filter((user) => user.email)
    .map((user) => {
      const customer = customersByUserId.get(user.id);
      const metadata = user.user_metadata as { username?: string; full_name?: string; name?: string } | null;
      const admin = adminsByEmail.get(user.email!.toLowerCase());
      return {
        id: user.id,
        name: customer?.full_name ?? metadata?.username ?? metadata?.full_name ?? metadata?.name ?? user.email!.split("@")[0],
        email: customer?.email ?? user.email ?? null,
        phone: customer?.phone ?? user.phone ?? "—",
        createdAt: customer?.created_at ?? user.created_at,
        orderCount: customer ? counts.get(customer.id) ?? 0 : 0,
        isAdmin: Boolean(admin),
        isPrimaryAdmin: admin?.is_primary_admin ?? false,
      };
    });
}

export async function canManageAdminRoles() {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user?.email) return false;
  const { data, error } = await createSupabaseAdminClient().from("admin_users")
    .select("is_primary_admin").ilike("email", user.email).maybeSingle();
  if (error) throw error;
  return data?.is_primary_admin === true;
}

export async function loadAdminSidebarSummary() {
  const db = createSupabaseAdminClient();
  const [pendingOrders, outOfStockProducts] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending_confirmation"),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true).eq("stock_tracked", true).eq("stock_quantity", 0),
  ]);
  if (pendingOrders.error || outOfStockProducts.error) throw pendingOrders.error ?? outOfStockProducts.error;
  return {
    pendingOrders: pendingOrders.count ?? 0,
    outOfStockProducts: outOfStockProducts.count ?? 0,
  };
}

export async function loadAdminOverview() {
  await connection();
  const db = createSupabaseAdminClient();
  const now = new Date();
  const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const monthStart = new Date(tomorrow);
  monthStart.setUTCDate(monthStart.getUTCDate() - 30);
  const [orders, activeProducts, customers, pendingOrders, admins, logins, trend] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
    db.from("customers").select("id", { count: "exact", head: true }),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending_confirmation"),
    db.from("admin_users").select("email", { count: "exact", head: true }),
    db.from("user_logins").select("id", { count: "exact", head: true }),
    db.from("orders").select("created_at, status, items:order_items(quantity, stock_reserved)").gte("created_at", monthStart.toISOString()).lt("created_at", tomorrow.toISOString()),
  ]);
  const error = [orders.error, activeProducts.error, customers.error, pendingOrders.error, admins.error, logins.error, trend.error].find(Boolean);
  if (error) throw error;

  const byDay = new Map<string, number>();
  const soldByDay = new Map<string, number>();
  const stockReducedByDay = new Map<string, number>();
  const byHour = Array.from({ length: 24 }, () => 0);
  const soldByHour = Array.from({ length: 24 }, () => 0);
  const stockReducedByHour = Array.from({ length: 24 }, () => 0);
  const dailyStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  for (const order of trend.data ?? []) {
    const createdAt = new Date(order.created_at);
    const day = createdAt.toISOString().slice(0, 10);
    const items = order.items ?? [];
    const soldQuantity = order.status === "cancelled" || order.status === "failed"
      ? 0
      : items.reduce((sum, item) => sum + item.quantity, 0);
    const stockReduced = items.reduce((sum, item) => sum + (item.stock_reserved ? item.quantity : 0), 0);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
    soldByDay.set(day, (soldByDay.get(day) ?? 0) + soldQuantity);
    stockReducedByDay.set(day, (stockReducedByDay.get(day) ?? 0) + stockReduced);
    if (createdAt >= dailyStart && createdAt < now) {
      const hour = Math.floor((createdAt.getTime() - dailyStart.getTime()) / (60 * 60 * 1000));
      byHour[hour] += 1;
      soldByHour[hour] += soldQuantity;
      stockReducedByHour[hour] += stockReduced;
    }
  }
  const chartDaily = byHour.map((count, index) => {
    const hour = new Date(dailyStart.getTime() + index * 60 * 60 * 1000);
    const nextHour = new Date(hour.getTime() + 60 * 60 * 1000);
    const formatHour = (date: Date) => date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
    return {
      label: index % 6 === 0 ? hour.toLocaleTimeString("id-ID", { hour: "2-digit", timeZone: "Asia/Jakarta" }) : "",
      detail: `${formatHour(hour)}–${formatHour(nextHour)} WIB`,
      count,
      productCount: soldByHour[index],
      stockReducedCount: stockReducedByHour[index],
    };
  });
  const weekStart = new Date(tomorrow);
  weekStart.setUTCDate(weekStart.getUTCDate() - 7);
  const chartWeekly = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setUTCDate(day.getUTCDate() + index);
    const key = day.toISOString().slice(0, 10);
    return {
      label: day.toLocaleDateString("id-ID", { weekday: "short", timeZone: "UTC" }),
      detail: day.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
      count: byDay.get(key) ?? 0,
      productCount: soldByDay.get(key) ?? 0,
      stockReducedCount: stockReducedByDay.get(key) ?? 0,
    };
  });
  const chartMonthly = Array.from({ length: 30 }, (_, index) => {
    const day = new Date(monthStart);
    day.setUTCDate(day.getUTCDate() + index);
    return {
      label: index % 5 === 0 || index === 29 ? String(day.getUTCDate()) : "",
      detail: day.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
      count: byDay.get(day.toISOString().slice(0, 10)) ?? 0,
      productCount: soldByDay.get(day.toISOString().slice(0, 10)) ?? 0,
      stockReducedCount: stockReducedByDay.get(day.toISOString().slice(0, 10)) ?? 0,
    };
  });
  return {
    orderCount: orders.count ?? 0,
    activeProductCount: activeProducts.count ?? 0,
    customerCount: customers.count ?? 0,
    pendingOrderCount: pendingOrders.count ?? 0,
    adminCount: admins.count ?? 0,
    loginCount: logins.count ?? 0,
    charts: { daily: chartDaily, weekly: chartWeekly, monthly: chartMonthly },
  };
}
