import "server-only";
import { getAdminDb } from "@/lib/auth/admin";
import { reportBounds, type ReportFilters } from "@/lib/sales-report-filters";

type AdminDb = Awaited<ReturnType<typeof getAdminDb>>;
export const REPORT_PAGE_SIZE = 100;

export async function loadSalesRows(db: AdminDb, filters: ReportFilters, offset: number, limit: number) {
  const bounds = reportBounds(filters);
  let query = db.from("orders")
    .select("id, order_number, created_at, status, payment_status, payment_method, total_amount, customer_name_snapshot, customer:customers(full_name)")
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + limit - 1);
  if (bounds.from) query = query.gte("created_at", bounds.from);
  if (bounds.until) query = query.lt("created_at", bounds.until);
  if (filters.payment === "failed") query = query.or("payment_status.eq.failed,and(status.eq.cancelled,payment_status.eq.unpaid)");
  else if (filters.payment === "unpaid") query = query.eq("payment_status", "unpaid").neq("status", "cancelled");
  else if (filters.payment !== "all") query = query.eq("payment_status", filters.payment);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) => {
    const customer = Array.isArray(row.customer) ? row.customer[0] : row.customer;
    return {
      id: row.id, orderNumber: row.order_number, createdAt: row.created_at,
      status: row.status, paymentStatus: row.payment_status, paymentMethod: row.payment_method,
      total: row.total_amount, customerName: row.customer_name_snapshot ?? customer?.full_name ?? "Pelanggan",
    };
  });
}

export async function loadSalesSummary(db: AdminDb, filters: ReportFilters) {
  const { from, until } = reportBounds(filters);
  const { data, error } = await db.rpc("admin_sales_report_summary", { p_from: from, p_until: until, p_payment: filters.payment });
  if (error) throw error;
  return data as { count: number; paidCount: number; revenue: number };
}

export type SalesRow = Awaited<ReturnType<typeof loadSalesRows>>[number];
