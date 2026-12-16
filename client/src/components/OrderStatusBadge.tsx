// Color-coded status pill for order states (PENDING, PAID, PROCESSING, SHIPPED, DELIVERED, CANCELLED).

import type { OrderStatus } from "@/types";

const STATUS_STYLES: Record<OrderStatus, string> = {
  PENDING: "bg-amber-500/15 text-amber-300 ring-amber-400/35",
  PAID: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/35",
  PROCESSING: "bg-sky-500/15 text-sky-300 ring-sky-400/35",
  SHIPPED: "bg-indigo-500/15 text-indigo-300 ring-indigo-400/35",
  DELIVERED: "bg-teal-500/15 text-teal-300 ring-teal-400/35",
  CANCELLED: "bg-rose-500/15 text-rose-300 ring-rose-400/35",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ring-1 ring-inset " +
        STATUS_STYLES[status]
      }
    >
      {status}
    </span>
  );
}