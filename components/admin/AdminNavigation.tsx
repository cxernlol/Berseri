"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileSpreadsheet, LayoutDashboard, Package, ShoppingBag, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { LinkPendingIndicator } from "@/components/common/LinkPendingIndicator";

const links = [
  { label: "Ringkasan", href: "/admin", icon: LayoutDashboard },
  { label: "Pesanan", href: "/admin/pesanan", icon: ShoppingBag },
  { label: "Laporan", href: "/admin/laporan", icon: FileSpreadsheet },
  { label: "Produk", href: "/admin/produk", icon: Package },
  { label: "Pelanggan", href: "/admin/pelanggan", icon: UsersRound },
];

export function AdminNavigation({ mobile = false, collapsed = false }: { mobile?: boolean; collapsed?: boolean }) {
  const pathname = usePathname();
  return (
    <nav id={mobile ? undefined : "admin-desktop-navigation"} aria-label="Navigasi admin" className={mobile ? "mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden" : "hidden space-y-1 lg:block"}>
      {links.map(({ label, href, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link key={href} href={href} prefetch aria-current={active ? "page" : undefined} aria-label={collapsed && !mobile ? label : undefined} title={collapsed && !mobile ? label : undefined} className={cn(
            "relative min-h-11",
            mobile ? "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold" : `flex items-center rounded-xl py-3 text-sm font-semibold ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`,
            active ? "border-plum-100 bg-plum-50 text-plum-700" : "border-transparent text-plum-800/65 hover:bg-plum-50 hover:text-plum-700",
          )}>
            <Icon aria-hidden="true" className={mobile ? "h-4 w-4" : "h-[18px] w-[18px]"} />{!collapsed || mobile ? label : null}
            <LinkPendingIndicator />
          </Link>
        );
      })}
    </nav>
  );
}
