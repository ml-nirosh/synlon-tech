"use client";

// Customer order history page (/orders) listing past orders with pagination.

import { ArrowRight, Package } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { apiRequest, formatLkr } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import type { Order, PaginationMeta } from "@/types";

export default function MyOrdersPage() {
  const { user, initialized } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    apiRequest<{ items: Order[]; pagination: PaginationMeta }>(`/orders/my?page=${page}&limit=10`)
      .then((res) => {
        if (!active) return;
        setOrders(res.items);
        setPagination(res.pagination);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load orders");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, initialized, page]);

  if (!initialized || loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="vision-glass h-24 animate-pulse rounded-3xl" />
        ))}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="vision-glass mx-auto max-w-md rounded-3xl p-10 text-center">
        <p className="font-semibold text-white">Please sign in to view your orders.</p>
        <Link
          href="/login"
          className="vision-btn-primary mt-4 inline-flex rounded-full px-6 py-2.5 text-sm font-bold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">My Orders</h1>
        <p className="mt-1 text-xs text-slate-400">Track payments and delivery progress.</p>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-500/15 p-4 text-sm text-rose-300 ring-1 ring-rose-500/30">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="vision-glass rounded-3xl py-16 text-center">
          <Package className="mx-auto h-12 w-12 text-sky-400/60" />
          <p className="mt-3 text-lg font-bold text-white">No orders yet</p>
          <Link
            href="/shop"
            className="vision-btn-primary mt-4 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-3.5">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="vision-card flex flex-col justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-white">{order.orderNumber}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="text-xs text-slate-400">
                  {new Date(order.createdAt).toLocaleString()} &middot; {order.items.length} item(s)
                  &middot; {order.shippingCity}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <p className="text-base font-extrabold text-sky-300">
                  {formatLkr(order.totalCents)}
                </p>
                <ArrowRight className="h-5 w-5 text-slate-400" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="vision-btn-glass rounded-full px-5 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-400">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="vision-btn-glass rounded-full px-5 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}