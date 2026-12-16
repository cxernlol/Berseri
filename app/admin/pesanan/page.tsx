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
  return <AdminWorkspace view="orders" orders={orders} />;
}
