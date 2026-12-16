import { AdminDataError } from "@/components/admin/AdminDataError";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { loadAdminProducts } from "@/app/admin/data";

export default async function AdminProductsPage() {
  let products;
  let failed = false;
  try {
    products = await loadAdminProducts();
  } catch {
    failed = true;
  }
  if (failed || !products) return <AdminDataError section="produk" />;
  return <AdminWorkspace view="products" products={products} />;
}
