import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { getAdminRolePermissions, loadAdminCustomers } from "@/app/admin/data";

export default async function AdminCustomersPage() {
  let customers;
  let failed = false;
  try {
    const [loadedCustomers, permissions] = await Promise.all([loadAdminCustomers(), getAdminRolePermissions()]);
    customers = { rows: loadedCustomers, ...permissions };
  } catch {
    failed = true;
  }
  if (failed || !customers) return <AdminDataError section="pelanggan" />;
  return <AdminWorkspace view="customers" customers={customers.rows} canManageRoles={customers.canManageRoles} canDemotePrimary={customers.canDemotePrimary} />;
}
