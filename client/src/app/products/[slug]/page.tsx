"use client";

import { ArrowLeft, Check, Minus, Plus, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest, formatLkr } from "@/lib/api";
import { useCartStore } from "@/store/useCartStore";
import type { Product } from "@/types";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    apiRequest<{ product: Product }>(`/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) setProduct(res.product);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Product not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-3xl bg-slate-200" />
        <div className="space-y-4">
          <div className="h-8 w-2/3 animate-pulse rounded bg-slate-200" />
          <div className="h-24 animate-pulse rounded bg-slate-100" />
          <div className="h-12 w-1/3 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-lg font-semibold text-slate-800">{error ?? "Product not found"}</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Store
        </Link>
      </div>
    );
  }

  const image =
    product.images[0] ??
    "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80";
  const outOfStock = product.stock <= 0;

  function handleAdd() {
    if (!product || outOfStock) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        image,
        stock: product.stock,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to all products
      </Link>

      <div className="grid gap-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-2 md:p-10">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            priority
          />
        </div>

        <div className="flex flex-col justify-center space-y-5">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
              {product.category.name}
            </span>
            <span className="font-mono text-xs text-slate-400">SKU: {product.sku}</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{product.name}</h1>
          <p className="text-base leading-relaxed text-slate-600">{product.description}</p>

          <div className="border-y border-slate-100 py-4">
            <p className="text-3xl font-bold text-slate-900">{formatLkr(product.priceCents)}</p>
            <p className={`mt-1 text-sm font-medium ${outOfStock ? "text-rose-600" : "text-emerald-600"}`}>
              {outOfStock ? "Currently out of stock" : `In stock (${product.stock} units ready to ship)`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-xl border border-slate-200">
              <button
                type="button"
                disabled={qty <= 1 || outOfStock}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-12 text-center text-sm font-bold">{qty}</span>
              <button
                type="button"
                disabled={qty >= product.stock || outOfStock}
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                className="p-3 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition-colors ${
                outOfStock
                  ? "cursor-not-allowed bg-slate-200 text-slate-500"
                  : added
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900 text-white hover:bg-cyan-600"
              }`}
            >
              {added ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
              <span>{added ? "Added to Cart!" : "Add to Cart"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}