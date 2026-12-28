import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { canManageAdminRoles, loadAdminCustomers } from "@/app/admin/data";

export default async function AdminCustomersPage() {
  let customers;
  let failed = false;
  try {
    const [loadedCustomers, canManageRoles] = await Promise.all([loadAdminCustomers(), canManageAdminRoles()]);
    customers = { rows: loadedCustomers, canManageRoles };
  } catch {
    failed = true;
  }
  if (failed || !customers) return <AdminDataError section="pelanggan" />;
  return <AdminWorkspace view="customers" customers={customers.rows} canManageRoles={customers.canManageRoles} />;
}
