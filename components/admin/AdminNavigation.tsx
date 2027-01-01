"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileSpreadsheet, Image as ImageIcon, LayoutDashboard, Package, ShoppingBag, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { LinkPendingIndicator } from "@/components/common/LinkPendingIndicator";

const links = [
  { label: "Ringkasan", href: "/admin", icon: LayoutDashboard },
  { label: "Pesanan", href: "/admin/pesanan", icon: ShoppingBag },
  { label: "Laporan", href: "/admin/laporan", icon: FileSpreadsheet },
  { label: "Produk", href: "/admin/produk", icon: Package },
  { label: "Konten", href: "/admin/konten", icon: ImageIcon },
  { label: "Pelanggan", href: "/admin/pelanggan", icon: UsersRound },
];

export function AdminNavigation({ mobile = false, collapsed = false }: { mobile?: boolean; collapsed?: boolean }) {
  const pathname = usePathname();
  return (
    <nav id={mobile ? undefined : "admin-desktop-navigation"} aria-label="Navigasi admin" className={mobile ? "sticky top-0 z-30 -mx-3.5 -mt-1 mb-4 flex snap-x snap-mandatory gap-2 overflow-x-auto border-b border-plum-100/80 bg-[#f8f5f3]/95 px-3.5 py-2.5 backdrop-blur [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-7 sm:px-7 lg:hidden" : "hidden space-y-1 lg:block"}>
      {links.map(({ label, href, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link key={href} href={href} prefetch aria-current={active ? "page" : undefined} aria-label={collapsed && !mobile ? label : undefined} title={collapsed && !mobile ? label : undefined} className={cn(
            "relative min-h-11",
            mobile ? "inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-xs" : `flex items-center rounded-xl py-3 text-sm font-semibold ${collapsed ? "justify-center px-0" : "gap-3 px-3"}`,
            active ? cn("border-plum-100 bg-white text-plum-700", mobile ? "shadow-md" : "shadow-sm") : "border-transparent bg-transparent text-plum-800/65 hover:bg-white/70 hover:text-plum-700",
          )}>
            <Icon aria-hidden="true" className={mobile ? "h-4 w-4" : "h-[18px] w-[18px]"} />{!collapsed || mobile ? label : null}
            <LinkPendingIndicator />
          </Link>
        );
      })}
    </nav>
  );
}
