"use client";

import { useState } from "react";
import Link from "next/link";
import { Boxes, Flower2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { DashboardSignOut } from "@/components/auth/DashboardSignOut";
import { AdminNavigation } from "@/components/admin/AdminNavigation";
import { LanguageSwitcher } from "@/components/language/LanguageSwitcher";
import { IconSwap } from "@/components/ui/IconSwap";

export function AdminShell({ email, sidebarContent, children }: { email: string; sidebarContent?: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-dvh bg-[#f8f5f3] text-plum-900">
      <div className="mx-auto flex min-h-dvh max-w-[1600px]">
        <aside className={`sticky top-0 hidden h-dvh shrink-0 overflow-y-auto border-r border-plum-100 bg-white py-7 transition-[width] duration-200 ease-in-out motion-reduce:transition-none lg:flex lg:flex-col ${collapsed ? "w-20 px-3" : "w-64 px-5"}`}>
          <Link href="/" aria-label="Kembang Berseri Admin" className={`mb-10 flex items-center gap-3 px-2 ${collapsed ? "justify-center" : ""}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-plum-600 text-white"><Flower2 aria-hidden="true" className="h-5 w-5" /></span>
            {!collapsed ? <span><span className="block font-brand text-2xl leading-6 text-plum-800">Kembang</span><span className="text-[10px] font-bold tracking-[0.25em] text-plum-600">BERSERI ADMIN</span></span> : null}
          </Link>
          <div className={`mb-3 flex items-center ${collapsed ? "justify-center" : "justify-between px-3"}`}>
            {!collapsed ? <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-plum-800/75">Menu utama</p> : null}
            <button type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Perbesar menu" : "Perkecil menu"} aria-controls="admin-desktop-navigation" aria-expanded={!collapsed} title={collapsed ? "Perbesar menu" : "Perkecil menu"} className="flex ui-tap cursor-pointer items-center justify-center rounded-lg text-plum-700 transition-colors hover:bg-plum-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum-600">
              <IconSwap active={collapsed} on={<PanelLeftOpen className="h-4 w-4" />} off={<PanelLeftClose className="h-4 w-4" />} />
            </button>
          </div>
          <AdminNavigation collapsed={collapsed} />
          {!collapsed && sidebarContent ? <div className="mt-6">{sidebarContent}</div> : null}
          <div className={`mt-auto rounded-2xl bg-pastel-bg ${collapsed ? "p-2" : "p-4"}`}>
            {!collapsed ? <>
              <div className="mb-4 border-b border-plum-100 pb-4">
                <p className="truncate text-[11px] text-plum-800/75" title={email}>{email}</p>
                <DashboardSignOut className="mt-3 w-full" />
              </div>
              <p className="text-xs font-bold">Kembang Berseri</p>
            </> : <div className="flex flex-col gap-2"><DashboardSignOut compact className="w-full px-0" /></div>}
            <Link href="/" aria-label="Lihat website toko" title="Lihat website toko" className={`mt-2 inline-flex min-h-9 items-center justify-center text-xs font-semibold text-plum-600 hover:text-plum-800 ${collapsed ? "w-full" : ""}`}>
              {!collapsed ? <>Lihat website <Boxes aria-hidden="true" className="ml-1 h-3.5 w-3.5" /></> : <Boxes aria-hidden="true" className="h-4 w-4" />}
            </Link>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-7 sm:py-8 lg:px-10">
          <header className="mb-3 flex flex-col gap-3 border-b border-plum-100 pb-3.5 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-5">
            <div><h1 className="text-xl font-bold tracking-tight sm:text-3xl">Dashboard toko</h1><p className="mt-0.5 text-xs text-plum-800/75 sm:mt-1 sm:text-sm">Kelola pesanan, katalog, stok, pelanggan, dan konten.</p></div>
            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start"><LanguageSwitcher /><span className="hidden max-w-52 truncate rounded-full border border-plum-100 bg-white px-4 py-2 text-xs font-medium text-plum-800/75 sm:inline-block">{email}</span><div className="lg:hidden"><DashboardSignOut /></div></div>
          </header>
          <AdminNavigation mobile />
          {children}
        </main>
      </div>
    </div>
  );
}
