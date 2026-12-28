import { AdminDataError } from "@/components/admin/AdminDataError";
import { SalesReportView } from "@/components/admin/SalesReportView";
import { loadAdminOrders } from "@/app/admin/data";

export default async function AdminReportPage() {
  let orders;
  let failed = false;
  try {
    orders = await loadAdminOrders(500);
  } catch {
    failed = true;
  }
  if (failed || !orders) return <AdminDataError section="laporan" />;
  return <SalesReportView orders={orders} />;
}
