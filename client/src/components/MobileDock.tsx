"use client";

// Floating bottom navigation dock shown only on phones/tablets (hidden on lg+ desktop screens).

import { Home, LayoutGrid, Shield, ShoppingBag, Store, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";

export function MobileDock() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const { items, openDrawer } = useCartStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalQty = mounted ? items.reduce((sum, i) => sum + i.quantity, 0) : 0;

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-3 left-3 right-3 z-40 mx-auto max-w-md lg:hidden"
    >
      <div className="vision-dock grid grid-cols-5 items-center rounded-full px-2 py-2">
        <Link
          href="/"
          className={
            "flex flex-col items-center gap-0.5 rounded-full py-1 text-[10px] font-semibold " +
            (pathname === "/" ? "text-sky-400" : "text-slate-400 hover:text-white")
          }
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </Link>

        <Link
          href="/shop"
          className={
            "flex flex-col items-center gap-0.5 rounded-full py-1 text-[10px] font-semibold " +
            (pathname.startsWith("/shop") ? "text-sky-400" : "text-slate-400 hover:text-white")
          }
        >
          <Store className="h-4 w-4" />
          <span>Shop</span>
        </Link>

        <Link
          href="/categories"
          className={
            "flex flex-col items-center gap-0.5 rounded-full py-1 text-[10px] font-semibold " +
            (pathname.startsWith("/categories") ? "text-sky-400" : "text-slate-400 hover:text-white")
          }
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Browse</span>
        </Link>

        <button
          type="button"
          onClick={openDrawer}
          className="relative flex flex-col items-center gap-0.5 rounded-full py-1 text-[10px] font-semibold text-slate-300 hover:text-white"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Cart</span>
          {totalQty > 0 && (
            <span className="absolute right-3 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-500 px-1 text-[9px] font-extrabold text-white">
              {totalQty}
            </span>
          )}
        </button>

        <Link
          href={user?.role === "ADMIN" ? "/admin" : user ? "/orders" : "/login"}
          className={
            "flex flex-col items-center gap-0.5 rounded-full py-1 text-[10px] font-semibold " +
            (pathname.startsWith("/admin") || pathname.startsWith("/login")
              ? "text-sky-400"
              : "text-slate-400 hover:text-white")
          }
        >
          {user?.role === "ADMIN" ? <Shield className="h-4 w-4" /> : <User className="h-4 w-4" />}
          <span>{user?.role === "ADMIN" ? "Admin" : user ? "Orders" : "Account"}</span>
        </Link>
      </div>
    </nav>
  );
}