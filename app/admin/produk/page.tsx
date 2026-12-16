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
  return <><header className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-plum-600">Katalog</p><h2 className="mt-1 text-xl font-bold">Produk dan stok</h2><p className="mt-1 text-sm text-plum-800/60">Kelola foto, detail, harga, kategori, dan inventaris.</p></header><AdminWorkspace view="products" products={products} /></>;
}
