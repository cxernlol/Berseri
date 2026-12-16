import Link from "next/link";
import { Boxes, Flower2 } from "lucide-react";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { AdminNavigation } from "@/components/admin/AdminNavigation";

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f8f5f3] text-plum-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-64 shrink-0 border-r border-plum-100 bg-white px-5 py-7 lg:flex lg:flex-col">
          <Link href="/" className="mb-10 flex items-center gap-3 px-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-plum-600 text-white"><Flower2 aria-hidden="true" className="h-5 w-5" /></span>
            <span><span className="block font-brand text-2xl leading-6 text-plum-800">Kembang</span><span className="text-[10px] font-bold tracking-[0.25em] text-plum-600">BERSERI ADMIN</span></span>
          </Link>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-plum-800/45">Menu utama</p>
          <AdminNavigation />
          <div className="mt-auto rounded-2xl bg-pastel-bg p-4"><p className="text-xs font-bold">Kembang Berseri</p><Link href="/" className="mt-2 inline-flex text-xs font-semibold text-plum-600 hover:text-plum-800">Lihat website <Boxes aria-hidden="true" className="ml-1 h-3.5 w-3.5" /></Link></div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 sm:py-8 lg:px-10">
          <header className="mb-6 flex flex-col gap-4 border-b border-plum-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-semibold text-plum-800/55">Kembang Berseri <span className="px-1">/</span> Admin</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Dashboard toko</h1><p className="mt-1 text-sm text-plum-800/65">Kelola pesanan, katalog, stok, dan pelanggan.</p></div>
            <div className="flex items-center gap-3"><span className="hidden max-w-52 truncate rounded-full border border-plum-100 bg-white px-4 py-2 text-xs font-medium text-plum-800/65 sm:inline-block">{email}</span><DashboardSignOut /></div>
          </header>
          <AdminNavigation mobile />
          {children}
          <p className="mt-8 text-center text-[11px] text-plum-800/45">Dashboard admin Kembang Berseri</p>
        </main>
      </div>
    </div>
  );
}
