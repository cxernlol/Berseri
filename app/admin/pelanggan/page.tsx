import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { loadAdminCustomers } from "@/app/admin/data";

export default async function AdminCustomersPage() {
  let customers;
  let failed = false;
  try {
    customers = await loadAdminCustomers();
  } catch {
    failed = true;
  }
  if (failed || !customers) return <AdminDataError section="pelanggan" />;
  return <AdminWorkspace view="customers" customers={customers} />;
}
