"use client";

import { useState } from "react";
import Link from "next/link";
import { Boxes, Flower2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { AdminNavigation } from "@/components/admin/AdminNavigation";

export function AdminShell({ email, sidebarContent, children }: { email: string; sidebarContent?: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#f8f5f3] text-plum-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className={`sticky top-0 hidden h-screen shrink-0 border-r border-plum-100 bg-white py-7 transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex lg:flex-col ${collapsed ? "w-20 px-3" : "w-64 px-5"}`}>
          <Link href="/" aria-label="Kembang Berseri Admin" className={`mb-10 flex items-center gap-3 px-2 ${collapsed ? "justify-center" : ""}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-plum-600 text-white"><Flower2 aria-hidden="true" className="h-5 w-5" /></span>
            {!collapsed ? <span><span className="block font-brand text-2xl leading-6 text-plum-800">Kembang</span><span className="text-[10px] font-bold tracking-[0.25em] text-plum-600">BERSERI ADMIN</span></span> : null}
          </Link>
          <div className={`mb-3 flex items-center ${collapsed ? "justify-center" : "justify-between px-3"}`}>
            {!collapsed ? <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-plum-800/45">Menu utama</p> : null}
            <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Perbesar menu" : "Perkecil menu"} aria-controls="admin-desktop-navigation" aria-expanded={!collapsed} title={collapsed ? "Perbesar menu" : "Perkecil menu"} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-plum-700 transition-colors hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600">
              {collapsed ? <PanelLeftOpen aria-hidden="true" className="h-4 w-4" /> : <PanelLeftClose aria-hidden="true" className="h-4 w-4" />}
            </button>
          </div>
          <AdminNavigation collapsed={collapsed} />
          {!collapsed && sidebarContent ? <div className="mt-6">{sidebarContent}</div> : null}
          <div className={`mt-auto rounded-2xl bg-pastel-bg ${collapsed ? "p-2" : "p-4"}`}>
            {!collapsed ? <>
              <div className="mb-4 border-b border-plum-100 pb-4">
                <p className="truncate text-[11px] text-plum-800/60" title={email}>{email}</p>
                <DashboardSignOut className="mt-3 w-full" />
              </div>
              <p className="text-xs font-bold">Kembang Berseri</p>
            </> : <div className="flex flex-col gap-2"><DashboardSignOut compact className="w-full px-0" /></div>}
            <Link href="/" aria-label="Lihat website toko" title="Lihat website toko" className={`mt-2 inline-flex min-h-9 items-center justify-center text-xs font-semibold text-plum-600 hover:text-plum-800 ${collapsed ? "w-full" : ""}`}>
              {!collapsed ? <>Lihat website <Boxes aria-hidden="true" className="ml-1 h-3.5 w-3.5" /></> : <Boxes aria-hidden="true" className="h-4 w-4" />}
            </Link>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 sm:py-8 lg:px-10">
          <header className="mb-6 flex flex-col gap-4 border-b border-plum-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-semibold text-plum-800/55">Kembang Berseri <span className="px-1">/</span> Admin</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Dashboard toko</h1><p className="mt-1 text-sm text-plum-800/65">Kelola pesanan, katalog, stok, dan pelanggan.</p></div>
            <div className="flex items-center gap-3 lg:hidden"><span className="hidden max-w-52 truncate rounded-full border border-plum-100 bg-white px-4 py-2 text-xs font-medium text-plum-800/65 sm:inline-block">{email}</span><DashboardSignOut /></div>
          </header>
          <AdminNavigation mobile />
          {children}
          <p className="mt-8 text-center text-[11px] text-plum-800/45">Dashboard admin Kembang Berseri</p>
        </main>
      </div>
    </div>
  );
}
