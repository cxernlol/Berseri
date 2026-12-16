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
  return <><header className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-plum-600">Hubungan pelanggan</p><h2 className="mt-1 text-xl font-bold">Pelanggan</h2><p className="mt-1 text-sm text-plum-800/60">Cari pelanggan, lihat ringkasan pembelian, dan perbarui kontak.</p></header><AdminWorkspace view="customers" customers={customers} /></>;
}
