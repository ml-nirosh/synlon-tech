"use client";

// Displays active voucher codes (with 1-click Copy) and active Bank Card Offers on the Home page.

import { Check, Copy, CreditCard, Sparkles, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { usePriceFormatter } from "@/store/useSettingsStore";
import type { CardOffer, Promotion } from "@/types";

export function PromoBannerStrip() {
  const { formatPrice } = usePriceFormatter();
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [cardOffers, setCardOffers] = useState<CardOffer[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<{ promotions: Promotion[] }>("/promotions/active").catch(() => ({ promotions: [] })),
      apiRequest<{ offers: CardOffer[] }>("/card-offers/active").catch(() => ({ offers: [] })),
    ]).then(([promoRes, offerRes]) => {
      setPromos(promoRes.promotions);
      setCardOffers(offerRes.offers.filter((o) => o.showOnBanner));
    });
  }, []);

  if (promos.length === 0 && cardOffers.length === 0) return null;

  async function handleCopy(promo: Promotion) {
    try {
      await navigator.clipboard.writeText(promo.code);
      setCopiedId(promo.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Active Promotions &amp; Bank Card Offers</span>
      </div>

      <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {promos.map((promo) => {
          const offerLabel =
            promo.discountType === "PERCENTAGE"
              ? promo.discountValue + "% OFF"
              : formatPrice(promo.discountValue) + " OFF";
          const copied = copiedId === promo.id;

          return (
            <div
              key={promo.id}
              className="vision-glass flex items-center justify-between gap-4 rounded-2xl p-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-300 ring-1 ring-blue-400/35">
                    <Tag className="h-3 w-3" />
                    {offerLabel}
                  </span>
                  {promo.minOrderCents > 0 && (
                    <span className="text-[11px] text-slate-400">
                      Min {formatPrice(promo.minOrderCents)}
                    </span>
                  )}
                </div>
                <p className="truncate text-sm font-bold text-white">{promo.title}</p>
                {promo.description && (
                  <p className="line-clamp-1 text-xs text-slate-400">{promo.description}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => void handleCopy(promo)}
                className={
                  "shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-xs font-extrabold transition-all " +
                  (copied
                    ? "bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-white/10 text-white ring-1 ring-white/20 hover:bg-blue-500/30 hover:ring-blue-400/50")
                }
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied!" : promo.code}</span>
              </button>
            </div>
          );
        })}

        {cardOffers.map((offer) => {
          const offerLabel =
            offer.discountType === "PERCENTAGE"
              ? offer.discountValue + "% OFF"
              : formatPrice(offer.discountValue) + " OFF";
          const cardBadge =
            offer.cardType === "BOTH"
              ? "Credit & Debit"
              : offer.cardType === "CREDIT"
                ? "Credit Card"
                : "Debit Card";

          return (
            <div
              key={offer.id}
              className="vision-glass flex items-center justify-between gap-4 rounded-2xl p-4 ring-1 ring-emerald-400/20"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/35">
                    <CreditCard className="h-3 w-3" />
                    {offerLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-300">{cardBadge}</span>
                </div>
                <p className="truncate text-sm font-bold text-white">{offer.bankName}</p>
                <p className="line-clamp-1 text-xs text-slate-400">
                  {offer.title}
                  {offer.minOrderCents > 0 ? " (Min " + formatPrice(offer.minOrderCents) + ")" : ""}
                </p>
              </div>
              <span className="shrink-0 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-[10px] font-bold text-emerald-300 uppercase">
                At Checkout
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}