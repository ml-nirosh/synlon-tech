"use client";

// Full catalog page (/shop) with debounced search, in-stock & deals checkboxes,
// LKR min/max price filter, category filter, sorting, and pagination.

import { Filter, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { apiRequest } from "@/lib/api";
import type { Category, PaginationMeta, Product } from "@/types";

function ShopCatalogContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [category, setCategory] = useState(searchParams.get("category") ?? "");
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get("search") ?? "");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [dealsOnly, setDealsOnly] = useState(searchParams.get("deals") === "true");
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">(
    (searchParams.get("sort") as "newest" | "price_asc" | "price_desc") || "newest"
  );
  const [page, setPage] = useState(1);

  useEffect(() => {
    setCategory(searchParams.get("category") ?? "");
    const q = searchParams.get("search") ?? "";
    setSearchInput(q);
    setDebouncedSearch(q);
    setDealsOnly(searchParams.get("deals") === "true");
    const s = searchParams.get("sort");
    if (s === "newest" || s === "price_asc" || s === "price_desc") setSort(s);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>("/categories")
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ page: String(page), limit: "12", sort });
    if (category) params.set("category", category);
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (inStockOnly) params.set("inStock", "true");
    if (dealsOnly) params.set("deals", "true");
    if (minPrice && Number(minPrice) >= 0) params.set("minPrice", minPrice);
    if (maxPrice && Number(maxPrice) >= 0) params.set("maxPrice", maxPrice);

    apiRequest<{ items: Product[]; pagination: PaginationMeta }>(`/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setPagination(res.pagination);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load products");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, debouncedSearch, minPrice, maxPrice, inStockOnly, dealsOnly, sort, page]);

  function resetAll() {
    setCategory("");
    setSearchInput("");
    setDebouncedSearch("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setDealsOnly(false);
    setSort("newest");
    setPage(1);
    router.replace("/shop");
  }

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Filter className="h-4 w-4 text-sky-400" />
          <span>Filters</span>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:underline"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <div className="space-y-2">
        <label className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Search
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name or SKU..."
            className="vision-input w-full rounded-xl py-2.5 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Status</p>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-200 ring-1 ring-white/10">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded accent-blue-500"
          />
          In Stock Only
        </label>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/25">
          <input
            type="checkbox"
            checked={dealsOnly}
            onChange={(e) => {
              setDealsOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded accent-emerald-500"
          />
          On Sale / Deals Only
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Price Range (Rs)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="vision-input w-full rounded-xl px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="vision-input w-full rounded-xl px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">Categories</p>
        <button
          type="button"
          onClick={() => {
            setCategory("");
            setPage(1);
            setMobileFiltersOpen(false);
          }}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
            category === "" ? "bg-blue-500 text-white" : "text-slate-300 hover:bg-white/8"
          }`}
        >
          <span>All Categories</span>
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCategory(category === cat.slug ? "" : cat.slug);
              setPage(1);
              setMobileFiltersOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
              category === cat.slug ? "bg-blue-500 text-white" : "text-slate-300 hover:bg-white/8"
            }`}
          >
            <span>{cat.name}</span>
            <span className="text-[11px] opacity-75">{cat.productCount ?? 0}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400">
            <Link href="/" className="hover:text-sky-400">Home</Link> /{" "}
            <span className="text-white">Shop</span>
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white">
            {dealsOnly
              ? "Active Deals & Offers"
              : category
                ? (categories.find((c) => c.slug === category)?.name ?? "Shop")
                : "All Products"}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="vision-btn-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold lg:hidden"
        >
          {mobileFiltersOpen ? <X className="h-4 w-4" /> : <Filter className="h-4 w-4" />}
          <span>{mobileFiltersOpen ? "Hide Filters" : "Filters"}</span>
        </button>
      </div>

      {mobileFiltersOpen && (
        <div className="vision-glass rounded-3xl p-5 lg:hidden">{filterPanel}</div>
      )}

      <div className="grid gap-7 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="vision-glass sticky top-24 rounded-3xl p-5">{filterPanel}</div>
        </aside>

        <div className="space-y-5 lg:col-span-9">
          <div className="vision-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <p className="text-xs font-semibold text-slate-300">
              {pagination ? `${pagination.total} product(s)` : "Loading..."}
            </p>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as "newest" | "price_asc" | "price_desc");
                  setPage(1);
                }}
                aria-label="Sort products"
                className="bg-transparent text-xs font-bold text-white outline-none [&>option]:bg-[#0a1020]"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-500/15 p-4 text-sm text-rose-300 ring-1 ring-rose-500/30">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="vision-glass h-88 animate-pulse rounded-3xl" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="vision-glass rounded-3xl px-6 py-16 text-center">
              <p className="text-lg font-bold text-white">No products found</p>
              <p className="mt-1 text-xs text-slate-400">
                Try clearing filters, or add products via your Admin Console.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="vision-btn-primary mt-4 rounded-full px-6 py-2.5 text-xs font-bold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="vision-btn-glass rounded-full px-5 py-2 text-xs font-bold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs font-semibold text-slate-300">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="vision-btn-glass rounded-full px-5 py-2 text-xs font-bold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="vision-glass h-96 animate-pulse rounded-3xl" />}>
      <ShopCatalogContent />
    </Suspense>
  );
}