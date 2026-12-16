import "server-only";

import { connection } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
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
    .select("id, order_number, customer_id, status, payment_status, payment_method, total_amount, created_at, delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes")
    .order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;

  const ids = (rows ?? []).map((order) => order.id);
  const customerIds = [...new Set((rows ?? []).map((order) => order.customer_id).filter((id): id is string => Boolean(id)))];
  const [itemsResult, customersResult] = await Promise.all([
    ids.length ? db.from("order_items").select("id, order_id, product_name, quantity, line_total").in("order_id", ids) : Promise.resolve({ data: [], error: null }),
    customerIds.length ? db.from("customers").select("id, full_name, email, phone").in("id", customerIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (itemsResult.error || customersResult.error) throw itemsResult.error ?? customersResult.error;
  const customers = new Map((customersResult.data ?? []).map((customer) => [customer.id, customer]));
  const itemsByOrder = new Map<string, { name: string; quantity: number; lineTotal: number }[]>();
  for (const item of itemsResult.data ?? []) {
    const items = itemsByOrder.get(item.order_id) ?? [];
    items.push({ name: item.product_name, quantity: item.quantity, lineTotal: item.line_total });
    itemsByOrder.set(item.order_id, items);
  }

  return (rows ?? []).map((order) => {
    const customer = customers.get(order.customer_id ?? "");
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
      items: itemsByOrder.get(order.id) ?? [],
    };
  });
}

export async function loadAdminCustomers(): Promise<AdminCustomer[]> {
  const db = createSupabaseAdminClient();
  const [customersResult, countsResult] = await Promise.all([
    db.from("customers").select("id, full_name, email, phone, created_at").order("created_at", { ascending: false }).limit(500),
    db.from("customer_order_counts").select("customer_id, order_count"),
  ]);
  if (customersResult.error || countsResult.error) throw customersResult.error ?? countsResult.error;
  const counts = new Map((countsResult.data ?? []).map((row) => [row.customer_id, row.order_count]));
  return (customersResult.data ?? []).map((customer) => ({
    id: customer.id,
    name: customer.full_name,
    email: customer.email,
    phone: customer.phone,
    createdAt: customer.created_at,
    orderCount: counts.get(customer.id) ?? 0,
  }));
}

export async function loadAdminOverview() {
  await connection();
  const db = createSupabaseAdminClient();
  const now = new Date();
  const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const firstDay = new Date(tomorrow);
  firstDay.setUTCDate(firstDay.getUTCDate() - 7);
  const [orders, activeProducts, customers, pendingOrders, admins, logins, trend] = await Promise.all([
    db.from("orders").select("id", { count: "exact", head: true }),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
    db.from("customers").select("id", { count: "exact", head: true }),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending_confirmation"),
    db.from("admin_users").select("email", { count: "exact", head: true }),
    db.from("user_logins").select("id", { count: "exact", head: true }),
    db.from("orders").select("created_at, total_amount").gte("created_at", firstDay.toISOString()).lt("created_at", tomorrow.toISOString()),
  ]);
  const error = [orders.error, activeProducts.error, customers.error, pendingOrders.error, admins.error, logins.error, trend.error].find(Boolean);
  if (error) throw error;

  const byDay = new Map((trend.data ?? []).map((order) => [order.created_at.slice(0, 10), 0]));
  for (const order of trend.data ?? []) {
    const day = order.created_at.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  const chart = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(firstDay);
    day.setUTCDate(day.getUTCDate() + index);
    const key = day.toISOString().slice(0, 10);
    return {
      label: day.toLocaleDateString("id-ID", { weekday: "short", timeZone: "UTC" }),
      count: byDay.get(key) ?? 0,
    };
  });
  return {
    orderCount: orders.count ?? 0,
    activeProductCount: activeProducts.count ?? 0,
    customerCount: customers.count ?? 0,
    pendingOrderCount: pendingOrders.count ?? 0,
    adminCount: admins.count ?? 0,
    loginCount: logins.count ?? 0,
    chart,
  };
}
