"use client";

// Single order receipt & payment page (/orders/[id]).
// Shows itemized breakdown (discounts, delivery fee, payment fee) and PayHere sandbox / COD status.

import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { apiRequest } from "@/lib/api";
import { usePriceFormatter } from "@/store/useSettingsStore";
import type { Order } from "@/types";

interface PayHereCheckoutResponse {
  checkoutUrl: string;
  sandbox: boolean;
  payload: Record<string, string>;
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const { formatPrice, formatInstallmentPrice } = usePriceFormatter();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await apiRequest<{ order: Order }>("/orders/" + encodeURIComponent(orderId));
      setOrder(res.order);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load order");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  async function handleSandboxVerifiedPay() {
    if (!order) return;
    setPaying(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/payments/payhere/sandbox-simulate", {
        method: "POST",
        body: { orderId: order.id },
      });
      await loadOrder();
      setMessage("Payment verified via signed webhook.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Payment verification failed");
    } finally {
      setPaying(false);
    }
  }

  async function handlePayHereGatewayRedirect() {
    if (!order) return;
    setPaying(true);
    setError(null);
    try {
      const checkout = await apiRequest<PayHereCheckoutResponse>("/payments/payhere/checkout", {
        method: "POST",
        body: { orderId: order.id },
      });
      const form = document.createElement("form");
      form.method = "POST";
      form.action = checkout.checkoutUrl;
      for (const [key, value] of Object.entries(checkout.payload)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = value;
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not initialize PayHere checkout");
      setPaying(false);
    }
  }

  if (loading) return <div className="vision-glass h-72 animate-pulse rounded-3xl" />;

  if (!order) {
    return (
      <div className="vision-glass rounded-3xl p-10 text-center">
        <p className="text-lg font-bold text-white">{error ?? "Order not found"}</p>
        <Link
          href="/orders"
          className="vision-btn-primary mt-4 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Orders
        </Link>
      </div>
    );
  }

  const paymentLabel =
    order.paymentMethod === "COD"
      ? "Cash on Delivery"
      : order.paymentMethod === "KOKO"
        ? "Koko Pay (3x)"
        : order.paymentMethod === "DEBIT_CARD"
          ? "Debit Card"
          : "Credit Card";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-sky-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Orders
      </Link>

      {message && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-500/15 p-4 text-sm font-medium text-emerald-300 ring-1 ring-emerald-400/30">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-rose-500/15 p-4 text-sm font-medium text-rose-300 ring-1 ring-rose-500/30">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="vision-glass rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Order Number
            </p>
            <h1 className="mt-1 font-mono text-2xl font-black text-white">{order.orderNumber}</h1>
            <p className="mt-1 text-xs text-slate-400">
              {new Date(order.createdAt).toLocaleString()} | Payment: {paymentLabel}
              {order.paymentRef ? " | Ref: " + order.paymentRef : ""}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        {/* COD Confirmation Box vs Online Payment Action Box */}
        {order.status === "PENDING" && order.paymentMethod === "COD" && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl bg-emerald-500/12 p-5 ring-1 ring-emerald-400/30">
            <Banknote className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
            <div>
              <h2 className="font-bold text-white">Cash on Delivery Order Confirmed</h2>
              <p className="mt-1 text-xs text-slate-300">
                Stock is reserved. Please prepare{" "}
                <strong className="text-white">{formatPrice(order.totalCents)}</strong> when our
                courier delivers your package.
              </p>
            </div>
          </div>
        )}

        {order.status === "PENDING" && order.paymentMethod !== "COD" && (
          <div className="mt-6 rounded-2xl bg-blue-500/12 p-5 ring-1 ring-blue-400/30">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-sky-400" />
              <div className="flex-1">
                <h2 className="font-bold text-white">Complete {paymentLabel} Payment</h2>
                <p className="mt-1 text-xs text-slate-300">
                  {order.paymentMethod === "KOKO"
                    ? "Pay 3 instalments of " +
                      formatInstallmentPrice(order.totalCents, 3) +
                      " via Koko."
                    : "Stock is reserved for your order. Verify payment below to confirm dispatch."}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handleSandboxVerifiedPay}
                    className="vision-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4" />
                    {paying ? "Verifying..." : "Verify Sandbox Webhook Payment"}
                  </button>
                  {order.paymentMethod !== "KOKO" && (
                    <button
                      type="button"
                      disabled={paying}
                      onClick={handlePayHereGatewayRedirect}
                      className="vision-btn-glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      <span>PayHere Hosted Checkout</span>
                      <ExternalLink className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 space-y-3">
          <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">Items</h2>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 rounded-2xl bg-white/5 p-3 ring-1 ring-white/8"
            >
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white/10">
                  <Image
                    src={
                      item.product.images[0] ??
                      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80"
                    }
                    alt={item.product.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <Link
                    href={"/products/" + item.product.slug}
                    className="text-sm font-semibold text-white hover:text-sky-400"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-xs text-slate-400">
                    {formatPrice(item.unitPriceCentsSnap)} &times; {item.quantity}
                  </p>
                </div>
              </div>
              <p className="text-sm font-bold text-sky-300">
                {formatPrice(item.unitPriceCentsSnap * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 border-t border-white/10 pt-6 sm:grid-cols-2">
          <div className="space-y-1 text-xs text-slate-300">
            <h3 className="text-sm font-bold text-white">Delivery Details</h3>
            <p>{order.shippingName}</p>
            <p>{order.shippingPhone}</p>
            <p>
              {order.shippingAddress}, {order.shippingCity}
            </p>
            <p className="text-sky-300">
              Zone:{" "}
              {order.deliveryZone === "KANDY_FREE"
                ? "Kandy & Around"
                : order.deliveryZone === "OTHER_AREAS"
                  ? "Other Areas"
                  : "Store Pickup"}
            </p>
          </div>
          <div className="flex flex-col justify-end space-y-1 text-right text-xs">
            <p className="text-slate-400">Subtotal: {formatPrice(order.subtotalCents)}</p>
            {order.discountCents > 0 && (
              <p className="font-semibold text-emerald-400">
                Promo ({order.promoCode}): -{formatPrice(order.discountCents)}
              </p>
            )}
            {order.cardOfferDiscountCents > 0 && (
              <p className="font-semibold text-emerald-400">
                Card Offer ({order.cardOfferTitle}): -{formatPrice(order.cardOfferDiscountCents)}
              </p>
            )}
            <p className="text-slate-300">
              Delivery:{" "}
              {order.deliveryFeeCents === 0 ? "FREE" : formatPrice(order.deliveryFeeCents)}
            </p>
            {order.paymentFeeCents > 0 && (
              <p className="text-amber-300">
                {paymentLabel} Fee: +{formatPrice(order.paymentFeeCents)}
              </p>
            )}
            <p className="pt-1 text-2xl font-black text-white">{formatPrice(order.totalCents)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}