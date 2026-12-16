"use client";

// Slide-over right-side shopping cart drawer with backdrop blur, quantity controls, and checkout shortcut.

import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCartStore } from "@/store/useCartStore";
import { usePriceFormatter } from "@/store/useSettingsStore";

export function CartDrawer() {
  const { items, drawerOpen, closeDrawer, updateQuantity, removeItem } = useCartStore();
  const { formatPrice } = usePriceFormatter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeDrawer();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, closeDrawer]);

  if (!mounted || !drawerOpen) return null;

  const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end p-0 sm:p-3" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Close cart"
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/60 backdrop-blur-md transition-opacity"
      />

      <aside className="vision-drawer animate-drawer-slide relative z-10 flex h-full w-full max-w-[420px] flex-col overflow-hidden text-white sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <h2 className="text-base font-bold tracking-tight text-white">
            Cart <sup className="ml-0.5 text-xs font-extrabold text-sky-400">{totalCount}</sup>
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white/5 text-sky-400 ring-1 ring-white/12">
                <ShoppingBag className="h-9 w-9 stroke-[1.6]" />
              </div>
              <p className="mt-5 text-base font-semibold text-slate-200">
                Your cart is currently empty.
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="vision-btn-primary mt-5 inline-flex items-center justify-center rounded-full px-8 py-3 text-sm font-bold text-white"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/10">
              {items.map((item) => (
                <li key={item.productId} className="flex gap-4 py-4">
                  <Link
                    href={"/products/" + item.slug}
                    onClick={closeDrawer}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={"/products/" + item.slug}
                        onClick={closeDrawer}
                        className="line-clamp-2 text-sm font-semibold text-white hover:text-sky-400"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={"Remove " + item.name}
                        className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="mt-1 text-sm font-bold text-sky-300">
                      {formatPrice(item.priceCents * item.quantity)}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-white/15 bg-white/5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="p-1.5 text-slate-300 hover:text-white"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stock}
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="p-1.5 text-slate-300 hover:text-white disabled:opacity-35"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-400">Stock: {item.stock}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/10 bg-white/5 p-6 space-y-3">
            <div className="flex items-center justify-between text-base font-extrabold text-white">
              <span>Subtotal</span>
              <span>{formatPrice(subtotalCents)}</span>
            </div>
            <Link
              href="/cart"
              onClick={closeDrawer}
              className="vision-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={closeDrawer}
              className="w-full py-1 text-center text-xs font-medium text-slate-400 hover:text-white"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}