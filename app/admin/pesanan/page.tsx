import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { loadAdminOrdersPage } from "@/app/admin/data";

type Search = { q?: string; status?: string; payment?: string; page?: string };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const requestedPage = Number(params.page ?? 1);
  const status = params.status ?? "all";
  const payment = params.payment ?? "all";
  let orders;
  let pageData;
  let failed = false;
  try {
    pageData = await loadAdminOrdersPage({
      page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
      query: params.q?.trim().slice(0, 100),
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
    const redirect = new URLSearchParams({ q: params.q?.trim() ?? "", status, payment, page: String(totalPages) });
    return <AdminWorkspace view="orders" orders={orders} orderPage={{ ...pageData, page: totalPages }} orderQuery={params.q?.trim() ?? ""} orderStatus={status} orderPayment={payment} redirectPage={`/admin/pesanan?${redirect}`} />;
  }
  return <AdminWorkspace view="orders" orders={orders} orderPage={pageData} orderQuery={params.q?.trim() ?? ""} orderStatus={status} orderPayment={payment} />;
}
