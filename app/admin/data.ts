import "server-only";
import { getAdminDb } from "@/lib/auth/admin";
import { isDeveloperEmail } from "@/lib/auth/developer";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { jakartaDay } from "@/lib/sales-report-filters";
import type { AdminCustomer, AdminOrder, AdminProduct } from "@/components/admin/AdminWorkspace";

export async function loadAdminProducts(): Promise<AdminProduct[]> {
  const db = await getAdminDb();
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
  const db = await getAdminDb();
  const { data: rows, error } = await db.from("orders")
    .select("id, order_number, status, payment_status, payment_method, total_amount, created_at, delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes, tracking_number, customer_name_snapshot, customer_phone_snapshot, customer_email_snapshot, customer:customers(full_name, email, phone), items:order_items(product_name, quantity, line_total)")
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
      trackingNumber: order.tracking_number,
      customerName: order.customer_name_snapshot ?? customer?.full_name ?? "Pelanggan",
      customerEmail: order.customer_email_snapshot ?? customer?.email ?? null,
      customerPhone: order.customer_phone_snapshot ?? customer?.phone ?? "—",
      items: order.items.map((item: { product_name: string; quantity: number; line_total: number }) => ({ name: item.product_name, quantity: item.quantity, lineTotal: item.line_total })),
    };
  });
}

export type AdminOrderPage = {
  orders: AdminOrder[];
  count: number;
  page: number;
  pageSize: number;
};

export async function loadAdminOrdersPage(options: {
  page?: number;
  pageSize?: number;
  query?: string;
  status?: string;
  payment?: string;
}): Promise<AdminOrderPage> {
  const db = await getAdminDb();
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, options.pageSize ?? 25));
  const offset = (page - 1) * pageSize;
  let query = db.from("orders")
    .select("id, order_number, status, payment_status, payment_method, total_amount, created_at, delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes, tracking_number, customer_name_snapshot, customer_phone_snapshot, customer_email_snapshot, customer:customers(full_name, email, phone), items:order_items(product_name, quantity, line_total)", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (options.status && options.status !== "all") query = query.eq("status", options.status);
  if (options.payment && options.payment !== "all") query = query.eq("payment_status", options.payment);
  if (options.query?.trim()) {
    const search = options.query.trim().replace(/[\\%_(),]/g, "\\$&");
    const customerIds: string[] = [];
    for (let customerOffset = 0; ; customerOffset += 1000) {
      const { data: customers, error: customerError } = await db.from("customers")
        .select("id")
        .or(`full_name.ilike.%${search}%,phone.ilike.%${search}%,email.ilike.%${search}%`)
        .order("id")
        .range(customerOffset, customerOffset + 999);
      if (customerError) throw customerError;
      customerIds.push(...(customers ?? []).map((customer) => customer.id));
      if (!customers || customers.length < 1000) break;
    }
    const relationFilter = customerIds.length ? `customer_id.in.(${customerIds.join(",")})` : "";
    query = query.or([
      `order_number.ilike.%${search}%`,
      `customer_name_snapshot.ilike.%${search}%`,
      `customer_phone_snapshot.ilike.%${search}%`,
      `customer_email_snapshot.ilike.%${search}%`,
      ...(relationFilter ? [relationFilter] : []),
    ].join(","));
  }
  const { data: rows, error, count } = await query;
  if (error) throw error;
  const orders = (rows ?? []).map((order) => {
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
      trackingNumber: order.tracking_number,
      customerName: order.customer_name_snapshot ?? customer?.full_name ?? "Pelanggan",
      customerEmail: order.customer_email_snapshot ?? customer?.email ?? null,
      customerPhone: order.customer_phone_snapshot ?? customer?.phone ?? "—",
      items: order.items.map((item: { product_name: string; quantity: number; line_total: number }) => ({ name: item.product_name, quantity: item.quantity, lineTotal: item.line_total })),
    };
  });
  return { orders, count: count ?? 0, page, pageSize };
}

export async function loadAdminCustomers(): Promise<AdminCustomer[]> {
  const db = await getAdminDb();
  const [customersResult, countsResult, adminsResult] = await Promise.all([
    db.from("customers").select("id, auth_user_id, full_name, email, phone, created_at").order("created_at", { ascending: false }).limit(1000),
    db.from("customer_order_counts").select("customer_id, order_count"),
    db.from("admin_users").select("email, is_primary_admin"),
  ]);
  if (customersResult.error || countsResult.error || adminsResult.error) throw customersResult.error ?? countsResult.error ?? adminsResult.error;
  const counts = new Map((countsResult.data ?? []).map((row) => [row.customer_id, row.order_count]));
  const adminsByEmail = new Map((adminsResult.data ?? []).map((admin) => [admin.email.toLowerCase(), admin]));
  return (customersResult.data ?? [])
    .filter((customer) => customer.auth_user_id && !isDeveloperEmail(customer.email))
    .map((customer) => {
      const admin = customer.email ? adminsByEmail.get(customer.email.toLowerCase()) : undefined;
      return {
        id: customer.auth_user_id!,
        name: customer.full_name,
        email: customer.email,
        phone: customer.phone ?? "—",
        createdAt: customer.created_at,
        orderCount: counts.get(customer.id) ?? 0,
        isAdmin: Boolean(admin),
        isPrimaryAdmin: admin?.is_primary_admin ?? false,
      };
    });
}

export async function getAdminRolePermissions() {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return { canManageRoles: false, canDemotePrimary: false };
  const { data, error } = await createSupabaseAdminClient().from("admin_users")
    .select("is_primary_admin").eq("email", user.email.trim().toLowerCase()).maybeSingle();
  if (error) throw error;
  const canDemotePrimary = Boolean(data && isDeveloperEmail(user.email));
  return { canManageRoles: Boolean(data?.is_primary_admin || canDemotePrimary), canDemotePrimary };
}

export async function loadAdminSidebarSummary() {
  const db = await getAdminDb();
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

async function loadTrend(db: Awaited<ReturnType<typeof getAdminDb>>, from: Date, until: Date) {
  const rows: { created_at: string; status: string; payment_status: string; items: { quantity: number; stock_reserved: boolean }[] }[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db.from("orders")
      .select("created_at, status, payment_status, items:order_items(quantity, stock_reserved)")
      .gte("created_at", from.toISOString()).lt("created_at", until.toISOString())
      .order("created_at").order("id").range(offset, offset + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

export async function loadAdminOverview() {
  const db = await getAdminDb();
  const now = new Date();
  const tomorrow = new Date(`${jakartaDay(now)}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const monthStart = new Date(tomorrow);
  monthStart.setUTCDate(monthStart.getUTCDate() - 30);
  const [orders, activeProducts, customers, pendingOrders, admins, logins, trend] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
    db.from("customers").select("id", { count: "exact", head: true }),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending_confirmation"),
    db.from("admin_users").select("email", { count: "exact", head: true }),
    db.from("user_logins").select("id", { count: "exact", head: true }),
    loadTrend(db, new Date(monthStart.getTime() - 7 * 3600000), new Date(tomorrow.getTime() - 7 * 3600000)),
  ]);
  const error = [orders.error, activeProducts.error, customers.error, pendingOrders.error, admins.error, logins.error].find(Boolean);
  if (error) throw error;

  const byDay = new Map<string, number>();
  const soldByDay = new Map<string, number>();
  const stockReducedByDay = new Map<string, number>();
  const byHour = Array.from({ length: 24 }, () => 0);
  const soldByHour = Array.from({ length: 24 }, () => 0);
  const stockReducedByHour = Array.from({ length: 24 }, () => 0);
  const dailyStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  for (const order of trend) {
    const createdAt = new Date(order.created_at);
    const day = jakartaDay(createdAt);
    const items = order.items ?? [];
    const soldQuantity = order.status === "cancelled" || order.payment_status !== "paid"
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
