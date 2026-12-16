"use client";

// Browse-by-department page (/categories) with instant client-side category search.

import { ArrowRight, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { Category } from "@/types";

const CATEGORY_IMAGES: Record<string, string> = {
  smartphones: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=700&q=80",
  laptops: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=700&q=80",
  audio: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=80",
  wearables: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=700&q=80",
  accessories: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=700&q=80",
  "smart-home": "https://images.unsplash.com/photo-1558002038-1055907df827?w=700&q=80",
  cameras: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700&q=80",
  gaming: "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=700&q=80",
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>("/categories")
      .then((res) => setCategories(res.categories))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const visible = categories.filter((c) =>
    c.name.toLowerCase().includes(filter.trim().toLowerCase())
  );

  return (
    <div className="space-y-10">
      <div className="mx-auto max-w-2xl space-y-4 text-center">
        <p className="text-xs font-bold tracking-[0.22em] text-sky-400 uppercase">
          SynlonTek Departments
        </p>
        <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
          Shop By Category
        </h1>
        <div className="relative mx-auto max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter categories..."
            className="vision-input w-full rounded-full py-3 pl-11 pr-4 text-sm"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="vision-glass h-64 animate-pulse rounded-3xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="vision-card group overflow-hidden rounded-3xl p-3"
            >
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#0c1222]">
                <Image
                  src={
                    CATEGORY_IMAGES[cat.slug] ??
                    "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=700&q=80"
                  }
                  alt={cat.name}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between px-1.5 pt-4 pb-1">
                <div>
                  <h2 className="text-sm font-bold text-white group-hover:text-sky-300 sm:text-base">
                    {cat.name}
                  </h2>
                  <p className="text-xs text-slate-400">{cat.productCount ?? 0} Products</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/15 text-sky-400 ring-1 ring-blue-400/30 transition-colors group-hover:bg-blue-500 group-hover:text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}