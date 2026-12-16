import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { loadAdminOrders } from "@/app/admin/data";

export default async function AdminOrdersPage() {
  let orders;
  let failed = false;
  try {
    orders = await loadAdminOrders();
  } catch {
    failed = true;
  }
  if (failed || !orders) return <AdminDataError section="pesanan" />;
  return <><header className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-plum-600">Operasional</p><h2 className="mt-1 text-xl font-bold">Pesanan</h2><p className="mt-1 text-sm text-plum-800/60">Pantau detail, jadwal pengiriman, dan status pesanan.</p></header><AdminWorkspace view="orders" orders={orders} /></>;
}
