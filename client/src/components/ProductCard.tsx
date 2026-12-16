"use client";

// Reusable product card used on Home, Shop, and Related Products grids.
// Displays sale discount badge (when compareAtPriceCents is set), converted price, and quick Add to Cart.

import { Check, ShoppingBag, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCartStore } from "@/store/useCartStore";
import { usePriceFormatter } from "@/store/useSettingsStore";
import type { Product } from "@/types";

export function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  const { formatPrice } = usePriceFormatter();
  const [added, setAdded] = useState(false);

  const image =
    product.images[0] ??
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80";
  const outOfStock = product.stock <= 0;
  const hasSale =
    product.compareAtPriceCents !== null && product.compareAtPriceCents > product.priceCents;
  const discountPct = hasSale
    ? Math.round(
        ((product.compareAtPriceCents! - product.priceCents) / product.compareAtPriceCents!) * 100
      )
    : 0;

  function handleQuickAdd() {
    if (outOfStock) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        image,
        stock: product.stock,
      },
      1,
      true
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  }

  const badgeTone = outOfStock
    ? "bg-rose-500/90 text-white"
    : hasSale
      ? "bg-emerald-400/95 text-slate-950"
      : product.stock <= 5
        ? "bg-amber-400/90 text-slate-950"
        : "bg-blue-500/90 text-white";

  const buttonTone = outOfStock
    ? "cursor-not-allowed bg-white/5 text-slate-600"
    : added
      ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30"
      : "bg-blue-500/20 text-sky-300 ring-1 ring-blue-400/40 hover:bg-blue-500 hover:text-white";

  return (
    <article className="vision-card group flex flex-col overflow-hidden rounded-3xl p-3.5">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#0c1222] ring-1 ring-white/10">
        <Link href={"/products/" + product.slug} className="block h-full w-full">
          <Image
            src={image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <span
          className={
            "absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide backdrop-blur-md " +
            badgeTone
          }
        >
          {outOfStock
            ? "Out of Stock"
            : hasSale
              ? "Save " + discountPct + "%"
              : product.stock <= 5
                ? "Low Stock"
                : "In Stock"}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-1 pt-4 pb-1">
        <p className="text-[11px] font-semibold text-sky-400">{product.category.name}</p>

        <Link
          href={"/products/" + product.slug}
          className="mt-1 line-clamp-2 min-h-[2.6rem] text-sm font-bold leading-snug text-white transition-colors hover:text-sky-300"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex items-center gap-1 text-[11px] text-amber-400">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
          ))}
          <span className="ml-1 font-mono text-[10px] text-slate-400">{product.sku}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div className="min-w-0">
            <p className="text-base font-extrabold text-white sm:text-lg">
              {formatPrice(product.priceCents)}
            </p>
            {hasSale && (
              <p className="text-xs text-slate-500 line-through">
                {formatPrice(product.compareAtPriceCents!)}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleQuickAdd}
            aria-label={"Add " + product.name + " to cart"}
            className={
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all " +
              buttonTone
            }
          >
            {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}