"use client";

import { Check, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatLkr } from "@/lib/api";
import { useCartStore } from "@/store/useCartStore";
import type { Product } from "@/types";

export function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  const [added, setAdded] = useState(false);

  const image =
    product.images[0] ??
    "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80";
  const outOfStock = product.stock <= 0;

  function handleQuickAdd() {
    if (outOfStock) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.priceCents,
      image,
      stock: product.stock,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-transform duration-200 hover:-translate-y-1 hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Image
          src={image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 backdrop-blur-xs">
          {product.category.name}
        </span>
        {outOfStock && (
          <span className="absolute right-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white">
            Out of Stock
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-mono text-slate-400">{product.sku}</p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 text-base font-semibold text-slate-900 hover:text-cyan-700"
        >
          {product.name}
        </Link>
        <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">{product.description}</p>

        <div className="mt-auto flex items-center justify-between pt-4">
          <div>
            <p className="text-lg font-bold text-slate-900">{formatLkr(product.priceCents)}</p>
            <p className="text-xs text-slate-500">
              {outOfStock ? "Restocking soon" : `${product.stock} in stock`}
            </p>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
              outOfStock
                ? "cursor-not-allowed bg-slate-100 text-slate-400"
                : added
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-900 text-white hover:bg-cyan-600"
            }`}
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
            <span>{added ? "Added" : "Add"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}