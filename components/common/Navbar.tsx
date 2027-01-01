"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ShoppingCart, Menu, X, User, Search, ClipboardList, LogOut, Truck, Loader2, LayoutDashboard } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/language/LanguageProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { LinkPendingIndicator } from "@/components/common/LinkPendingIndicator";

interface NavbarProps {
  transparent?: boolean;
}

export function Navbar({ transparent }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems, isLoaded, openCart } = useCart();
  const { language, setLanguage } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  // Jika transparent tidak di-pass, otomatis transparan hanya di homepage "/"
  const isTransparent = transparent ?? pathname === "/";

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) setAccountMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    await createSupabaseBrowserClient().auth.signOut();
    setSigningOut(false);
    setIsAdmin(false);
    setAccountMenuOpen(false);
    router.replace("/");
    router.refresh();
  }

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let active = true;
    let currentUser: { user_metadata?: Record<string, unknown> } | null = null;
    const updateAvatar = async (user: { user_metadata?: Record<string, unknown> } | null) => {
      currentUser = user;
      if (!user) { setIsAuthenticated(false); setIsAdmin(false); setAvatarUrl(null); return; }
      setIsAuthenticated(true);
      try {
        const response = await fetch("/api/auth/admin-status", { cache: "no-store" });
        if (!response.ok) throw new Error(`Admin status returned ${response.status}`);
        const result = await response.json() as { isAdmin?: boolean };
        if (typeof result.isAdmin !== "boolean") throw new Error("Admin status response invalid");
        if (active && currentUser === user) setIsAdmin(result.isAdmin);
      } catch (error) {
        console.error("Could not load admin status", error);
        if (active && currentUser === user) setIsAdmin(false);
      }
      const path = user.user_metadata?.avatar_path;
      if (typeof path === "string") {
        const { data } = await supabase.storage.from("avatars").createSignedUrl(path, 3600);
        if (active && currentUser === user) setAvatarUrl(data?.signedUrl ?? null);
      } else {
        const fallback = user.user_metadata?.avatar_url;
        if (active) setAvatarUrl(typeof fallback === "string" && fallback.startsWith("https://") ? fallback : null);
      }
    };
    const refreshTimer = window.setInterval(() => { if (currentUser) void updateAvatar(currentUser); }, 50 * 60 * 1000);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => { if (active) void updateAvatar(session?.user ?? null); }, 0);
    });
    return () => { active = false; window.clearInterval(refreshTimer); subscription.unsubscribe(); };
  }, []);

  const navLinks = [
    { name: "Beranda", href: "/" },
    { name: "Katalog", href: "/katalog" },
    { name: "Tentang Kami", href: "/tentang" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href.split("?")[0].split("#")[0]);
  };

  // Gaya dinamis saat di atas hero transparan vs di halaman biasa
  const headerClasses = isTransparent
    ? cn(
        "absolute top-0 inset-x-0 z-50 transition-all duration-200 text-white",
        scrolled ? "bg-black/40 backdrop-blur-md py-4" : "bg-transparent py-5 sm:py-6"
      )
    : "sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-plum-100 text-plum-900 py-4";

  return (
    <header className={headerClasses}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo brand sebelumnya */}
          <Link href="/" className="flex flex-col items-center group">
            <span className="font-brand text-4xl sm:text-5xl text-plum-900 group-hover:text-plum-600 transition-colors tracking-tight leading-none">
              Kembang
            </span>
            <span className="text-[11px] sm:text-xs tracking-[0.35em] uppercase font-semibold text-plum-700/80 -mt-1 pl-1">
              Berseri
            </span>
          </Link>

          {/* SISI TENGAH: Menu Utama (Home, Shop, Contact Us, Articles, Decoration) */}
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative text-xs uppercase tracking-[0.18em] transition-all duration-200 py-1",
                    active
                      ? "font-bold"
                      : "font-light hover:opacity-80 opacity-90"
                  )}
                >
                  {link.name}
                  <LinkPendingIndicator />
                </Link>
              );
            })}
          </nav>

          {/* SISI KANAN: Bahasa, Search, User, Cart */}
          <div className="flex items-center gap-4 sm:gap-6">
            <select
              aria-label="Language"
              value={language.toUpperCase()}
              onChange={(event) => setLanguage(event.target.value.toLowerCase() as "id" | "en")}
              className="h-8 min-w-12 cursor-pointer rounded-md bg-transparent px-1 text-xs font-semibold tracking-widest focus:outline-hidden focus:ring-2 focus:ring-plum-300"
            >
              <option value="ID" className="bg-white text-plum-900">ID</option>
              <option value="EN" className="bg-white text-plum-900">EN</option>
            </select>

            {/* Ikon Search */}
            <Link
              href="/katalog"
              className="p-1 hover:opacity-75 transition-opacity"
              aria-label="Cari Produk"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.5]" />
            </Link>

            {/* Ikon User / Auth */}
            {isAuthenticated ? <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((open) => !open)}
                className="flex h-8 w-8 items-center justify-center rounded-full p-1 transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                aria-label="Akun Saya"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
              >
                {avatarUrl ? (
                  <Image src={avatarUrl} alt="" width={24} height={24} unoptimized className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <User className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.5]" />
                )}
              </button>
              {accountMenuOpen ? (
                <div role="menu" className="absolute right-0 top-full z-60 mt-3 w-52 overflow-hidden ui-popover border border-plum-100 bg-white text-plum-900 shadow-xl">
                  {isAdmin ? <Link href="/admin" role="menuitem" onClick={() => setAccountMenuOpen(false)} className="flex items-center min-h-11 gap-3 ui-popover-item px-3 py-2.5 text-sm font-medium transition-colors hover:bg-pastel-bg">
                    <LayoutDashboard className="h-4 w-4 text-plum-600" aria-hidden="true" />Dashboard admin
                  </Link> : null}
                  {!isAdmin ? <>
                    <Link href="/dashboard/pengaturan" role="menuitem" onClick={() => setAccountMenuOpen(false)} className="flex items-center min-h-11 gap-3 ui-popover-item px-3 py-2.5 text-sm font-medium transition-colors hover:bg-pastel-bg">
                      <User className="h-4 w-4 text-plum-600" aria-hidden="true" />Pengaturan akun
                    </Link>
                    <Link href="/dashboard/pesanan" role="menuitem" onClick={() => setAccountMenuOpen(false)} className="flex items-center min-h-11 gap-3 ui-popover-item px-3 py-2.5 text-sm font-medium transition-colors hover:bg-pastel-bg">
                      <ClipboardList className="h-4 w-4 text-plum-600" aria-hidden="true" />Riwayat Pesanan
                    </Link>
                    <Link href="/lacak" role="menuitem" onClick={() => setAccountMenuOpen(false)} className="flex items-center min-h-11 gap-3 ui-popover-item px-3 py-2.5 text-sm font-medium transition-colors hover:bg-pastel-bg">
                      <Truck className="h-4 w-4 text-plum-600" aria-hidden="true" />Lacak Pesanan
                    </Link>
                  </> : null}
                  <div className="my-1 border-t border-plum-100" />
                  <button type="button" role="menuitem" disabled={signingOut} onClick={signOut} className="flex w-full cursor-pointer items-center min-h-11 gap-3 ui-popover-item px-3 py-2.5 text-left text-sm font-medium text-red-700 transition-all hover:bg-red-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60">
                    {signingOut ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4" aria-hidden="true" />}
                    <span>{signingOut ? "Keluar…" : "Logout"}</span>
                  </button>
                </div>
              ) : null}
            </div> : (
              <Link href="/masuk" className="p-1 transition-opacity hover:opacity-75" aria-label="Akun Saya">
                <User className="h-4 w-4 stroke-[1.5] sm:h-5 sm:w-5" />
              </Link>
            )}

            {/* Ikon Keranjang dengan Badge Jumlah Item */}
            <button
              type="button"
              onClick={openCart}
              className="relative p-1 hover:opacity-75 transition-opacity cursor-pointer"
              aria-label="Buka Keranjang Belanja"
            >
              <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.5]" />
              {isLoaded && totalItems > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-plum-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Tombol Hamburger di Layar Mobile */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1 hover:opacity-75 transition-opacity"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6 stroke-[1.5]" />
              ) : (
                <Menu className="w-6 h-6 stroke-[1.5]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
          <div
            className={cn(
              "ui-reveal lg:hidden px-6 pt-4 pb-8 flex flex-col gap-4 border-t mt-4",
              isTransparent
                ? "bg-neutral-950/95 backdrop-blur-lg border-white/10 text-white"
                : "bg-white border-plum-100 text-plum-900"
            )}
          >
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "relative text-xs uppercase tracking-[0.2em] py-2 transition-colors",
                    active
                      ? cn("font-bold", isTransparent ? "text-white" : "text-plum-900")
                      : "font-light opacity-80"
                  )}
                >
                  {link.name}
                  <LinkPendingIndicator />
                </Link>
              );
            })}

            <Link
              href="/lacak"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "relative text-xs uppercase tracking-[0.2em] py-2 transition-colors",
                isActive("/lacak")
                  ? cn("font-bold", isTransparent ? "text-white" : "text-plum-900")
                  : "font-light opacity-80"
              )}
            >
              Lacak Pesanan
              <LinkPendingIndicator />
            </Link>

            <Link
              href={isAuthenticated ? (isAdmin ? "/admin" : "/dashboard") : "/masuk"}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 text-center py-2.5 text-xs uppercase tracking-[0.2em] font-medium bg-white text-black hover:bg-neutral-200 transition-colors"
            >
              {isAuthenticated ? (isAdmin ? "Dashboard admin" : "Akun Saya") : "Masuk / Akun"}
            </Link>
          </div>
        )}
    </header>
  );
}
