"use client";

// Dynamic store footer pulling live address, hours, phone, email, and store name from useSettingsStore.

import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { StoreBrand } from "@/components/StoreBrand";
import { useSettingsStore } from "@/store/useSettingsStore";

export function Footer() {
  const settings = useSettingsStore((s) => s.settings);

  return (
    <footer className="mt-12 border-t border-white/10 bg-[#04060d]/90 pb-20 backdrop-blur-xl lg:pb-0">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <StoreBrand size="sm" />
          <p className="text-xs leading-relaxed text-slate-400">
            Next-generation tech marketplace delivering authentic flagship gear across Sri Lanka.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold tracking-widest text-white uppercase">Explore</h3>
          <ul className="space-y-2 text-xs text-slate-400">
            <li><Link href="/shop" className="hover:text-white">Shop All</Link></li>
            <li><Link href="/categories" className="hover:text-white">Categories</Link></li>
            <li><Link href="/orders" className="hover:text-white">My Orders</Link></li>
            <li><Link href="/contact" className="hover:text-white">Support &amp; Contact</Link></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold tracking-widest text-white uppercase">
            Showroom &amp; Contact
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <span>{settings.openingHours}</span>
            </li>
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <span>{settings.phone}</span>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
              <span>{settings.email}</span>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold tracking-widest text-white uppercase">Payments</h3>
          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
            {["VISA", "Mastercard", "PayHere", "Koko", "COD"].map((item) => (
              <span
                key={item}
                className="rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-slate-200"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>
            &copy; {new Date().getFullYear()} {settings.storeName}. Built with Next.js, Express
            &amp; PostgreSQL.
          </p>
          <p>Sri Lanka &middot; LKR (Rs)</p>
        </div>
      </div>
    </footer>
  );
}