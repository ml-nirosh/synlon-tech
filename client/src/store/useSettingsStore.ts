"use client";

// Global store settings + LKR/USD currency switcher state.
// Provides usePriceFormatter() so all prices convert live using the admin's USD exchange rate.

import { create } from "zustand";
import { apiRequest } from "@/lib/api";
import type { CurrencyCode, StoreSetting } from "@/types";

export const DEFAULT_SETTINGS: StoreSetting = {
  id: "default",
  storeName: "SynlonTek",
  logoUrl: null,
  address: "No. 42 Peradeniya Road, Kandy, Sri Lanka",
  phone: "+94 81 234 5678 / +94 77 123 4567",
  email: "support@synlontek.lk",
  whatsappNumber: null,
  openingHours: "Mon - Sat: 10:00 AM - 7:00 PM | Sun: 11:00 AM - 5:00 PM",
  maintenanceMode: false,
  maintenanceMessage: "We are upgrading our systems for a faster experience. We will be back shortly.",
  usdExchangeRate: 300,
  kandyDeliveryFeeCents: 0,
  otherAreaDeliveryFeeCents: 40000,
  freeDeliveryAreas: "Kandy, Peradeniya, Katugastota, Kundasale, Digana",
  codFeeCents: 0,
  creditCardFeePercent: 0,
  debitCardFeePercent: 0,
  kokoFeePercent: 10,
};

interface SettingsState {
  settings: StoreSetting;
  loaded: boolean;
  currency: CurrencyCode;
  fetchSettings: () => Promise<void>;
  setSettings: (next: StoreSetting) => void;
  setCurrency: (code: CurrencyCode) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,
  currency: "LKR",

  fetchSettings: async () => {
    try {
      const saved =
        typeof window !== "undefined" ? window.localStorage.getItem("synlon-currency") : null;
      const currency: CurrencyCode = saved === "USD" ? "USD" : "LKR";
      const res = await apiRequest<{ settings: StoreSetting }>("/settings");
      set({ settings: res.settings, loaded: true, currency });
    } catch {
      set({ loaded: true });
    }
  },

  setSettings: (next) => set({ settings: next, loaded: true }),

  setCurrency: (code) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("synlon-currency", code);
    }
    set({ currency: code });
  },
}));

export function formatMoney(priceCents: number, currency: CurrencyCode, usdRate: number): string {
  const lkr = priceCents / 100;
  if (currency === "USD") {
    const safeRate = usdRate > 0 ? usdRate : 300;
    const usd = lkr / safeRate;
    return (
      "$" +
      usd.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }
  return (
    "Rs " +
    lkr.toLocaleString("en-LK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function usePriceFormatter() {
  const currency = useSettingsStore((s) => s.currency);
  const usdRate = useSettingsStore((s) => s.settings.usdExchangeRate);

  return {
    currency,
    usdRate,
    formatPrice: (priceCents: number) => formatMoney(priceCents, currency, usdRate),
    formatInstallmentPrice: (priceCents: number, months = 3) =>
      formatMoney(Math.round(priceCents / months), currency, usdRate),
  };
}