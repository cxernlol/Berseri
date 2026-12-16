import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { loadAdminOrders, loadAdminOverview } from "@/app/admin/data";

export default async function AdminOverviewPage() {
  let overview;
  let recentOrders;
  let failed = false;
  try {
    [overview, recentOrders] = await Promise.all([loadAdminOverview(), loadAdminOrders(5)]);
  } catch {
    failed = true;
  }
  if (failed || !overview || !recentOrders) return <AdminDataError section="ringkasan" />;
  return <>
    <header className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-plum-600">Ringkasan</p><h2 className="mt-1 text-xl font-bold">Ikhtisar toko</h2></header>
    <AdminWorkspace view="overview" overview={overview} orders={recentOrders} />
  </>;
}
