"use client";

import {
  AlertTriangle,
  Archive,
  Box,
  CheckCircle2,
  DollarSign,
  Package,
  Plus,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { apiRequest, formatLkr } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import type { AdminStats, Category, Order, OrderStatus, Product } from "@/types";

const ORDER_STATUSES: OrderStatus[] = [
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminDashboardPage() {
  const { user, initialized } = useAuthStore();
  const [tab, setTab] = useState<"orders" | "products">("orders");

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Add Product Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [priceLkr, setPriceLkr] = useState("");
  const [stock, setStock] = useState("10");
  const [imageUrl, setImageUrl] = useState(
    "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80"
  );
  const [categoryId, setCategoryId] = useState("");
  const [saving, setSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, ordersRes, productsRes, catsRes] = await Promise.all([
        apiRequest<{ stats: AdminStats }>("/orders/admin/stats"),
        apiRequest<{ items: Order[] }>("/orders/admin/all?limit=30"),
        apiRequest<{ items: Product[] }>("/products/admin/all?limit=50"),
        apiRequest<{ categories: Category[] }>("/categories"),
      ]);
      setStats(statsRes.stats);
      setOrders(ordersRes.items);
      setProducts(productsRes.items);
      setCategories(catsRes.categories);
      if (catsRes.categories[0] && !categoryId) {
        setCategoryId(catsRes.categories[0].id);
      }
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to load admin dashboard",
      });
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    if (initialized && user?.role === "ADMIN") {
      void loadDashboard();
    } else if (initialized) {
      setLoading(false);
    }
  }, [initialized, user, loadDashboard]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setBanner(null);
    try {
      await apiRequest(`/orders/${orderId}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      setBanner({ type: "ok", text: `Order status updated to ${nextStatus}.` });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Status update failed",
      });
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const numericLkr = Math.round(Number(priceLkr) * 100);
      await apiRequest("/products", {
        method: "POST",
        body: {
          sku,
          name,
          slug: slug || toSlug(name),
          description,
          priceCents: numericLkr,
          stock: Number(stock),
          images: [imageUrl],
          categoryId,
          isActive: true,
        },
      });
      setSku("");
      setName("");
      setSlug("");
      setDescription("");
      setPriceLkr("");
      setStock("10");
      setShowAddForm(false);
      setBanner({ type: "ok", text: "New product created and published to storefront." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not create product",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickRestock(product: Product, delta: number) {
    const nextStock = Math.max(0, product.stock + delta);
    try {
      await apiRequest(`/products/${product.id}`, {
        method: "PATCH",
        body: { stock: nextStock },
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
      );
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Stock update failed",
      });
    }
  }

  async function handleToggleActive(product: Product) {
    try {
      if (product.isActive) {
        await apiRequest(`/products/${product.id}`, { method: "DELETE" });
      } else {
        await apiRequest(`/products/${product.id}`, {
          method: "PATCH",
          body: { isActive: true },
        });
      }
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Action failed",
      });
    }
  }

  if (!initialized || loading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (user?.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-amber-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Admin Access Required</h1>
        <p className="mt-1 text-sm text-slate-500">
          Use the 1-click Demo Admin button on the Sign In page to inspect the dashboard.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage Synlon Tech inventory, pricing, and customer order fulfillment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium ${
            banner.type === "ok"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{banner.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Paid Revenue</span>
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatLkr(stats.totalRevenueCents)}
            </p>
            <p className="mt-1 text-xs text-slate-500">{stats.paidOrdersCount} paid order(s)</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Total Orders</span>
              <Package className="h-4 w-4 text-cyan-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.totalOrders}</p>
            <p className="mt-1 text-xs text-amber-700">{stats.pendingOrders} awaiting payment</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Active Catalog</span>
              <Box className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.totalProducts}</p>
            <p className="mt-1 text-xs text-slate-500">Published SKUs</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-bold uppercase">Low Stock Alerts</span>
              <AlertTriangle className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.lowStockCount}</p>
            <p className="mt-1 text-xs text-slate-500">Products with &le; 5 units</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
            tab === "orders"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("products")}
          className={`border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
            tab === "products"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Inventory &amp; Products ({products.length})
        </button>
      </div>

      {/* ORDERS TAB */}
      {tab === "orders" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <Link
                      href={`/orders/${order.id}`}
                      className="font-mono font-bold text-slate-900 hover:text-cyan-700"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-slate-400">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{order.shippingName}</p>
                    <p className="text-xs text-slate-500">{order.shippingCity}</p>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {formatLkr(order.totalCents)}
                  </td>
                  <td className="px-4 py-3">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3">
                    {order.status === "CANCELLED" ? (
                      <span className="text-xs text-slate-400">Locked</span>
                    ) : (
                      <select
                        value={order.status}
                        onChange={(e) =>
                          void handleStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        aria-label={`Update status for ${order.orderNumber}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        {order.status === "PENDING" && <option value="PENDING">PENDING</option>}
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No orders found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === "products" && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-cyan-600"
            >
              <Plus className="h-4 w-4" />
              {showAddForm ? "Close Form" : "Add New Product"}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateProduct}
              className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-2"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700">SKU</label>
                <input
                  type="text"
                  required
                  placeholder="SYN-CH-009"
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Category</label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Product Name</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setSlug(toSlug(e.target.value));
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">URL Slug</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(toSlug(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Price (LKR)</label>
                <input
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  placeholder="4500"
                  value={priceLkr}
                  onChange={(e) => setPriceLkr(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Initial Stock</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Product Image URL (HTTPS)
                </label>
                <input
                  type="url"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-cyan-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-cyan-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Publish Product"}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">SKU &amp; Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock Control</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{product.name}</p>
                      <p className="font-mono text-xs text-slate-400">
                        {product.sku} &middot; {product.category.name}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatLkr(product.priceCents)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleQuickRestock(product, -1)}
                          className="rounded-md border border-slate-200 px-2 py-0.5 text-xs font-bold hover:bg-slate-100"
                        >
                          -1
                        </button>
                        <span
                          className={`min-w-8 text-center font-bold ${
                            product.stock <= 5 ? "text-rose-600" : "text-slate-800"
                          }`}
                        >
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleQuickRestock(product, 5)}
                          className="rounded-md border border-slate-200 px-2 py-0.5 text-xs font-bold hover:bg-slate-100"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          product.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {product.isActive ? "Active" : "Archived"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(product)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        {product.isActive ? "Archive" : "Restore"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}