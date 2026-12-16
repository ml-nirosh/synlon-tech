"use client";

import { AlertCircle, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest, formatLkr } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import type { Order } from "@/types";

export default function CartPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { items, updateQuantity, removeItem, clearCart } = useCartStore();

  const [mounted, setMounted] = useState(false);
  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("Colombo");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (user && !shippingName) {
      setShippingName(user.name);
    }
  }, [user, shippingName]);

  if (!mounted) {
    return <div className="h-64 animate-pulse rounded-3xl bg-slate-200" />;
  }

  const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (items.length === 0) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<{ order: Order }>("/orders", {
        method: "POST",
        body: {
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
        },
      });
      clearCart();
      router.push(`/orders/${res.order.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not place order");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-slate-300 bg-white px-8 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-slate-300" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-1 text-sm text-slate-500">
          Add earbuds, chargers, speakers, or power banks to get started.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-600"
        >
          Browse Products
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
        Shopping Cart &amp; Checkout
      </h1>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Cart Items List */}
        <div className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <div
              key={item.productId}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <Link
                href={`/products/${item.slug}`}
                className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100"
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </Link>

              <div className="flex-1">
                <Link
                  href={`/products/${item.slug}`}
                  className="font-semibold text-slate-900 hover:text-cyan-700"
                >
                  {item.name}
                </Link>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  {formatLkr(item.priceCents)} each
                </p>
                <p className="text-xs text-slate-400">Max available: {item.stock}</p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="flex items-center rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    className="p-2 text-slate-600 hover:text-slate-900"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-bold">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.stock}
                    onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    className="p-2 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <p className="w-28 text-right font-bold text-slate-900">
                  {formatLkr(item.priceCents * item.quantity)}
                </p>

                <button
                  type="button"
                  onClick={() => removeItem(item.productId)}
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary & Shipping Form */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs h-fit">
          <h2 className="text-lg font-bold text-slate-900">Shipping &amp; Summary</h2>

          <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Items ({items.reduce((s, i) => s + i.quantity, 0)})</span>
              <span>{formatLkr(subtotalCents)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Islandwide Delivery</span>
              <span className="font-semibold text-emerald-600">FREE</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span>{formatLkr(subtotalCents)}</span>
            </div>
          </div>

          {!user ? (
            <div className="mt-5 space-y-3">
              <p className="text-sm text-slate-600">
                Sign in (or use the 1-click Demo Customer button) to complete your order.
              </p>
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-cyan-600"
              >
                Sign In to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleCheckout} className="mt-5 space-y-3.5">
              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">Recipient Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+94 77 123 4567"
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Delivery Address</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  placeholder="42 Galle Road, Dehiwala"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">City</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition-colors hover:bg-cyan-600 disabled:opacity-50"
              >
                {submitting ? "Reserving Stock..." : "Place Order & Proceed to PayHere"}
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-center text-xs text-slate-400">
                Prices &amp; stock are atomically verified on the server.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}