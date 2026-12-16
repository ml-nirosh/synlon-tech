"use client";

// Sticky frosted-glass top navigation bar.
// Includes brand logo, main links, LKR/USD toggle, expandable search, account/admin buttons, and cart trigger.

import { LogOut, Menu, Package, Search, Shield, ShoppingBag, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StoreBrand } from "@/components/StoreBrand";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { useSettingsStore } from "@/store/useSettingsStore";

const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Categories", href: "/categories" },
  { label: "New Arrivals", href: "/shop?sort=newest" },
  { label: "Deals", href: "/shop?deals=true" },
  { label: "Support", href: "/contact" },
];

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const { items, openDrawer } = useCartStore();
  const { currency, setCurrency } = useSettingsStore();

  const [mounted, setMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalQty = mounted ? items.reduce((sum, i) => sum + i.quantity, 0) : 0;

  async function onLogout() {
    await logout();
    setMobileMenuOpen(false);
    router.push("/");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    router.push(q ? "/shop?search=" + encodeURIComponent(q) : "/shop");
  }

  return (
    <header className="vision-nav sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/">
            <StoreBrand />
          </Link>
        </div>

        <nav className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/5 px-1.5 py-1 lg:flex">
          {NAV_LINKS.map((item) => {
            const base = item.href.split("?")[0] ?? item.href;
            const active =
              pathname === base && item.label !== "New Arrivals" && item.label !== "Deals";
            return (
              <Link
                key={item.label}
                href={item.href}
                className={
                  "rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all " +
                  (active
                    ? "bg-white/15 text-white shadow-xs"
                    : "text-slate-300 hover:bg-white/10 hover:text-white")
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* LKR / USD Currency Switcher */}
          <div
            role="group"
            aria-label="Select currency"
            className="inline-flex items-center rounded-full border border-white/15 bg-white/5 p-0.5 text-[11px] font-bold"
          >
            <button
              type="button"
              onClick={() => setCurrency("LKR")}
              className={
                "rounded-full px-2.5 py-1 transition-all " +
                (currency === "LKR" ? "bg-blue-500 text-white" : "text-slate-400 hover:text-white")
              }
            >
              LKR
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              className={
                "rounded-full px-2.5 py-1 transition-all " +
                (currency === "USD" ? "bg-blue-500 text-white" : "text-slate-400 hover:text-white")
              }
            >
              USD
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Toggle search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          {user && (
            <Link
              href="/orders"
              title="My Orders"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/12 hover:text-white sm:inline-flex"
            >
              <Package className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden xl:inline">Orders</span>
            </Link>
          )}

          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className={
                "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-all " +
                (pathname.startsWith("/admin")
                  ? "bg-blue-500 text-white shadow-md shadow-blue-500/30"
                  : "bg-blue-500/20 text-sky-300 ring-1 ring-blue-400/40 hover:bg-blue-500/30")
              }
            >
              <Shield className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          {user ? (
            <button
              type="button"
              onClick={onLogout}
              title={"Sign out (" + user.name + ")"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{user.name.split(" ")[0]}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 text-xs font-semibold text-white transition-colors hover:border-sky-400/50 hover:bg-white/15"
            >
              <User className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}

          <button
            type="button"
            onClick={openDrawer}
            aria-label="Open shopping cart"
            className="vision-btn-primary relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-white"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-extrabold text-white">
              {totalQty}
            </span>
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-white/10 bg-[#060a16]/95 px-4 py-3.5 backdrop-blur-2xl">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search smartphones, laptops, audio, wearables, SKU..."
                className="vision-input w-full rounded-full py-2.5 pl-11 pr-4 text-sm"
              />
            </div>
            <button
              type="submit"
              className="vision-btn-primary rounded-full px-6 py-2.5 text-xs font-bold text-white"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#060a16]/95 px-4 py-5 space-y-4 backdrop-blur-2xl lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="vision-input w-full rounded-full py-2.5 pl-10 pr-4 text-sm"
            />
          </form>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="vision-btn-glass rounded-2xl px-3.5 py-2.5 text-center text-xs font-semibold"
              >
                {item.label}
              </Link>
            ))}
            {user && (
              <Link
                href="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="vision-btn-glass rounded-2xl px-3.5 py-2.5 text-center text-xs font-semibold text-sky-300"
              >
                My Orders
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}