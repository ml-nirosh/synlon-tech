"use client";

import {
  AlertCircle,
  ArrowLeft,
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
import { apiRequest, formatLkr } from "@/lib/api";
import type { Order } from "@/types";

interface PayHereCheckoutResponse {
  checkoutUrl: string;
  sandbox: boolean;
  payload: Record<string, string>;
}

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await apiRequest<{ order: Order }>(`/orders/${encodeURIComponent(orderId)}`);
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
      setMessage(
        "Payment verified via signed PayHere webhook (MD5 signature & LKR amount matched)."
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Payment simulation failed");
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

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-slate-200" />;
  }

  if (!order) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-lg font-semibold text-slate-800">{error ?? "Order not found"}</p>
        <Link
          href="/orders"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Orders
      </Link>

      {message && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Order Number
            </p>
            <h1 className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Placed on {new Date(order.createdAt).toLocaleString()}
              {order.paymentRef && ` · Payment Ref: ${order.paymentRef}`}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        {/* Payment Action Panel for Pending Orders */}
        {order.status === "PENDING" && (
          <div className="mt-6 rounded-2xl border border-cyan-200 bg-cyan-50/70 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-cyan-700" />
              <div className="flex-1">
                <h2 className="font-bold text-slate-900">Complete Payment via PayHere</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Stock has been atomically reserved for your order. Verify payment below to confirm.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handleSandboxVerifiedPay}
                    className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CreditCard className="h-4 w-4" />
                    {paying ? "Verifying..." : "Pay Now (Signed Sandbox Webhook Demo)"}
                  </button>

                  <button
                    type="button"
                    disabled={paying}
                    onClick={handlePayHereGatewayRedirect}
                    className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <span>PayHere Hosted Checkout</span>
                    <ExternalLink className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Order Items */}
        <div className="mt-6 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Items</h2>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
            >
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                  <Image
                    src={
                      item.product.images[0] ??
                      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400&q=80"
                    }
                    alt={item.product.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="text-sm font-semibold text-slate-900 hover:text-cyan-700"
                  >
                    {item.product.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {formatLkr(item.unitPriceCentsSnap)} &times; {item.quantity}
                  </p>
                </div>
              </div>
              <p className="text-sm font-bold text-slate-900">
                {formatLkr(item.unitPriceCentsSnap * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        {/* Shipping + Total */}
        <div className="mt-6 grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div className="text-sm">
            <h3 className="font-bold text-slate-900">Delivery Details</h3>
            <p className="mt-1 text-slate-600">{order.shippingName}</p>
            <p className="text-slate-600">{order.shippingPhone}</p>
            <p className="text-slate-600">
              {order.shippingAddress}, {order.shippingCity}
            </p>
          </div>
          <div className="flex flex-col justify-end text-right">
            <p className="text-sm text-slate-500">Order Total</p>
            <p className="text-2xl font-extrabold text-slate-900">{formatLkr(order.totalCents)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}