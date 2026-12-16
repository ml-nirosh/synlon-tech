"use client";

// Storefront Home page: Hero showcase, trust strip, live promotions/card offers,
// brand bar, category cards, featured products, promo tiles, Care+ banner, and newsletter box.

import {
  ArrowRight,
  ChevronRight,
  CreditCard,
  Gift,
  GraduationCap,
  Headphones,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { PromoBannerStrip } from "@/components/PromoBannerStrip";
import { apiRequest } from "@/lib/api";
import type { Category, Product } from "@/types";

const CATEGORY_VISUALS: Record<string, string> = {
  smartphones: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=600&q=80",
  laptops: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80",
  audio: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
  wearables: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=600&q=80",
  accessories: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&q=80",
  "smart-home": "https://images.unsplash.com/photo-1558002038-1055907df827?w=600&q=80",
  cameras: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=80",
  gaming: "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=600&q=80",
};

const BRANDS = ["APPLE", "SAMSUNG", "ASUS", "DJI", "SONY", "ANKER", "LOGITECH", "DELL"];

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest<{ categories: Category[] }>("/categories").catch(() => ({ categories: [] })),
      apiRequest<{ items: Product[] }>("/products?limit=8&sort=newest").catch(() => ({ items: [] })),
    ])
      .then(([catRes, prodRes]) => {
        setCategories(catRes.categories);
        setProducts(prodRes.items);
      })
      .finally(() => setLoading(false));
  }, []);

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  }

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* 1. Hero Section + Glowing Glass Pedestal + 4-Col Trust Bar */}
      <section className="space-y-6">
        <div className="vision-glass relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-12 sm:py-14 lg:py-16">
          <div className="pointer-events-none absolute -right-20 -top-24 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="text-xs font-bold tracking-[0.26em] text-sky-400 uppercase">
                Technology For Life
              </p>
              <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.05]">
                Upgrade{" "}
                <span className="bg-gradient-to-r from-sky-300 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
                  Your World
                </span>
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
                Discover flagship tech, wireless audio, and smart electronics designed to power
                your everyday life across Sri Lanka.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/shop"
                  className="vision-btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/shop?deals=true"
                  className="vision-btn-glass inline-flex items-center gap-1.5 rounded-full px-6 py-3.5 text-sm font-semibold text-slate-200"
                >
                  <span>Explore Deals</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-center lg:col-span-6">
              <div className="relative aspect-[4/3] w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#090e1c]/80 p-2 shadow-2xl shadow-blue-950/60">
                <div className="relative h-full w-full overflow-hidden rounded-2xl">
                  <Image
                    src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1100&q=85"
                    alt="Flagship Audio & Next-Gen Tech"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050811]/60 via-transparent to-transparent" />
                </div>
              </div>
              <div className="mt-4 h-3 w-3/4 max-w-sm rounded-full bg-gradient-to-r from-transparent via-blue-400/70 to-transparent blur-md" />
              <div className="h-px w-2/3 max-w-xs bg-gradient-to-r from-transparent via-sky-300/80 to-transparent" />
            </div>
          </div>
        </div>

        {/* 4-Column Trust Strip */}
        <div className="vision-glass grid grid-cols-2 divide-y divide-white/10 overflow-hidden rounded-3xl sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {[
            { icon: Truck, title: "Free Shipping", desc: "Islandwide express delivery" },
            { icon: ShieldCheck, title: "Secure Checkout", desc: "100% encrypted PayHere flow" },
            { icon: RotateCcw, title: "Easy Returns", desc: "Hassle-free replacement policy" },
            { icon: Headphones, title: "Expert Support", desc: "Dedicated Sri Lankan tech team" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col items-center gap-2 px-4 py-5 text-center sm:flex-row sm:text-left lg:justify-center"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400 ring-1 ring-blue-400/30">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white sm:text-sm">{item.title}</p>
                  <p className="text-[11px] text-slate-400">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Admin Promotions Strip */}
      <PromoBannerStrip />

      {/* 2. Partner Brands Strip */}
      <section className="flex flex-wrap items-center justify-around gap-x-8 gap-y-4 border-y border-white/10 py-5">
        {BRANDS.map((brand) => (
          <Link
            key={brand}
            href={`/shop?search=${encodeURIComponent(brand)}`}
            className="text-xs font-extrabold tracking-[0.22em] text-slate-500 transition-colors hover:text-white sm:text-sm"
          >
            {brand}
          </Link>
        ))}
      </section>

      {/* 3. Shop By Category */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Shop By Category
          </h2>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {categories.slice(0, 6).map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="vision-card group flex flex-col overflow-hidden rounded-2xl p-3 text-center"
            >
              <div className="relative aspect-square overflow-hidden rounded-xl bg-[#0c1222]">
                <Image
                  src={
                    CATEGORY_VISUALS[cat.slug] ??
                    "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&q=80"
                  }
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-3 text-xs font-bold text-white group-hover:text-sky-300 sm:text-sm">
                {cat.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Explore &rarr;</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Featured Products */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            Featured Products
          </h2>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="vision-glass h-80 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="vision-glass flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-sky-400 ring-1 ring-blue-400/35">
              <PlusCircle className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-white">Your Storefront Catalog is Ready</h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400 sm:text-sm">
              Sign in with your Admin account and add products manually from the Admin Console.
            </p>
            <Link
              href="/admin"
              className="vision-btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white"
            >
              Open Admin Console <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Dual Promo Banners */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="vision-glass relative overflow-hidden rounded-3xl p-7 sm:p-8">
          <div className="relative z-10 max-w-xs space-y-3">
            <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">Seasonal Deals</p>
            <h3 className="text-2xl font-black text-white sm:text-3xl">Up to 30% Off</h3>
            <p className="text-xs leading-relaxed text-slate-300">
              On selected flagship laptops, wireless audio, and smart wearables.
            </p>
            <Link
              href="/shop?deals=true"
              className="vision-btn-glass mt-2 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white"
            >
              Shop the Sale <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="pointer-events-none absolute -bottom-14 -right-14 h-52 w-52 rounded-full bg-blue-500/25 blur-3xl" />
        </div>

        <div className="vision-glass relative overflow-hidden rounded-3xl p-7 sm:p-8">
          <div className="relative z-10 max-w-xs space-y-3">
            <p className="text-xs font-bold tracking-wider text-indigo-400 uppercase">New Arrivals</p>
            <h3 className="text-2xl font-black text-white sm:text-3xl">Just Landed</h3>
            <p className="text-xs leading-relaxed text-slate-300">
              Be the first to experience the latest generation of smart gadgets.
            </p>
            <Link
              href="/shop?sort=newest"
              className="vision-btn-glass mt-2 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white"
            >
              Discover Now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="pointer-events-none absolute -bottom-14 -right-14 h-52 w-52 rounded-full bg-indigo-500/25 blur-3xl" />
        </div>
      </section>

      {/* 6. SYNLON CARE+ Banner */}
      <section className="vision-glass relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-12">
        <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="relative z-10 grid items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <p className="text-xs font-extrabold tracking-[0.22em] text-sky-400 uppercase">
              SynlonTek Care+
            </p>
            <h2 className="text-2xl font-black text-white sm:text-4xl">
              Complete Protection For Your Devices
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-slate-300">
              Extended warranty, accidental damage coverage, and priority diagnostic replacement at
              our Colombo service center.
            </p>
            <Link
              href="/contact"
              className="vision-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-white"
            >
              Learn More <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="flex justify-center md:col-span-5">
            <div className="flex h-36 w-36 items-center justify-center rounded-[2rem] bg-gradient-to-br from-blue-500/25 to-indigo-600/20 ring-1 ring-blue-400/40 shadow-2xl shadow-blue-500/25 sm:h-44 sm:w-44">
              <ShieldCheck className="h-20 w-20 text-sky-400 stroke-[1.4]" />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Bottom Perks */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: RefreshCw, title: "Trade-In & Save", desc: "Upgrade your gear with trade-in credit." },
          { icon: CreditCard, title: "Flexible Payments", desc: "Pay securely via PayHere cards or EMI." },
          { icon: Gift, title: "Gift Cards", desc: "Digital e-vouchers for every tech lover." },
          { icon: GraduationCap, title: "Student Discounts", desc: "Exclusive offers on study gear." },
        ].map((perk) => {
          const Icon = perk.icon;
          return (
            <div key={perk.title} className="vision-glass flex items-start gap-3.5 rounded-2xl p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-sky-400 ring-1 ring-blue-400/30">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white">{perk.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{perk.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* 8. Newsletter Glass Bar */}
      <section className="vision-glass rounded-3xl px-6 py-8 sm:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-white sm:text-2xl">
              Stay Ahead with <span className="text-sky-400">SynlonTek</span>
            </h2>
            <p className="text-xs text-slate-400 sm:text-sm">
              Subscribe for early product drops, exclusive deals, and tech insights.
            </p>
          </div>

          {subscribed ? (
            <p className="rounded-full bg-emerald-500/15 px-5 py-2.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/35">
              Subscribed! You&apos;re on the VIP drop list.
            </p>
          ) : (
            <form onSubmit={handleSubscribe} className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="vision-input flex-1 rounded-full px-5 py-3 text-sm"
              />
              <button
                type="submit"
                className="vision-btn-primary rounded-full px-7 py-3 text-xs font-bold text-white"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}