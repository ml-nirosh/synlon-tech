"use client";

// Wraps page content to enforce Maintenance Mode when enabled by the admin.
// Always allows /login, /admin, and logged-in ADMIN users through so admins never get locked out.

import { Clock, Mail, Phone, ShieldAlert, Wrench } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { StoreBrand } from "@/components/StoreBrand";
import { useAuthStore } from "@/store/useAuthStore";
import { useSettingsStore } from "@/store/useSettingsStore";

export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { settings, loaded } = useSettingsStore();
  const { user, initialized } = useAuthStore();

  const isBypassRoute = pathname.startsWith("/admin") || pathname.startsWith("/login");
  const isAdmin = user?.role === "ADMIN";

  if (!loaded || !initialized || !settings.maintenanceMode) {
    return <>{children}</>;
  }

  if (isAdmin || isBypassRoute) {
    return (
      <>
        {isAdmin && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-500/15 px-4 py-3 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/35">
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
              Maintenance Mode is ACTIVE. Regular visitors currently see the maintenance screen.
            </span>
            <Link href="/admin" className="font-bold text-white underline hover:text-sky-300">
              Manage in Store Settings
            </Link>
          </div>
        )}
        {children}
      </>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl items-center justify-center py-10">
      <div className="vision-glass w-full space-y-6 rounded-[2rem] p-8 text-center sm:p-12">
        <div className="flex justify-center">
          <StoreBrand />
        </div>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35">
          <Wrench className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold tracking-[0.22em] text-amber-300 uppercase">
            Scheduled Maintenance
          </p>
          <h1 className="text-3xl font-black tracking-tight text-white">
            We&apos;ll Be Right Back
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-300">
            {settings.maintenanceMessage}
          </p>
        </div>

        <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 text-left text-xs text-slate-300 sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <span>{settings.phone}</span>
          </div>
          <div className="flex items-start gap-2.5">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <span>{settings.email}</span>
          </div>
          <div className="flex items-start gap-2.5 sm:col-span-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <span>{settings.openingHours}</span>
          </div>
        </div>

        <div className="pt-2">
          <Link href="/login" className="text-xs font-semibold text-slate-400 hover:text-sky-400">
            Store Administrator Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}