import { redirect } from "next/navigation";
import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { loadAdminOrdersPage } from "@/app/admin/data";

type Search = { q?: string | string[]; status?: string | string[]; payment?: string | string[]; page?: string | string[] };
const one = (value?: string | string[]) => Array.isArray(value) ? value[0] : value;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const requestedPage = Number(one(params.page) ?? 1);
  const status = one(params.status) ?? "all";
  const payment = one(params.payment) ?? "all";
  const query = one(params.q)?.trim().slice(0, 100) ?? "";
  let orders;
  let pageData;
  let failed = false;
  try {
    pageData = await loadAdminOrdersPage({
      page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 1000000) : 1,
      query,
      status,
      payment,
    });
    orders = pageData.orders;
  } catch {
    failed = true;
  }
  if (failed || !orders || !pageData) return <AdminDataError section="pesanan" />;
  const totalPages = Math.max(1, Math.ceil(pageData.count / pageData.pageSize));
  if (requestedPage > totalPages) {
    const redirectParams = new URLSearchParams({ q: query, status, payment, page: String(totalPages) });
    redirect(`/admin/pesanan?${redirectParams}`);
  }
  return <AdminWorkspace view="orders" orders={orders} orderPage={pageData} orderQuery={query} orderStatus={status} orderPayment={payment} />;
}
