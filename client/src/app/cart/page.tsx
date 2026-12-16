"use client";

// Full Cart & Checkout page (/cart).
// Lets customers pick delivery zone (Kandy free / Other areas / Pickup), payment method (COD / Card / Koko),
// apply promo codes & bank card offers, and submit shipping details to create an order.

import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { usePriceFormatter, useSettingsStore } from "@/store/useSettingsStore";
import type { CardOffer, DeliveryZone, Order, PaymentMethod } from "@/types";

interface AppliedPromo {
  code: string;
  title: string;
  discountCents: number;
}

export default function CartPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const settings = useSettingsStore((s) => s.settings);
  const { formatPrice, formatInstallmentPrice, currency } = usePriceFormatter();
  const { items, updateQuantity, removeItem, clearCart } = useCartStore();

  const [mounted, setMounted] = useState(false);
  const [shippingName, setShippingName] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("Kandy");

  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>("KANDY_FREE");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [cardOffers, setCardOffers] = useState<CardOffer[]>([]);
  const [selectedCardOfferId, setSelectedCardOfferId] = useState<string>("");

  const [promoInput, setPromoInput] = useState("");
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    apiRequest<{ offers: CardOffer[] }>("/card-offers/active")
      .then((res) => setCardOffers(res.offers))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user && !shippingName) setShippingName(user.name);
  }, [user, shippingName]);

  const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);

  // Filter eligible card offers based on selected Credit / Debit Card payment method
  const eligibleCardOffers = useMemo(() => {
    if (paymentMethod !== "CREDIT_CARD" && paymentMethod !== "DEBIT_CARD") return [];
    return cardOffers.filter((offer) => {
      if (offer.cardType === "BOTH") return true;
      if (paymentMethod === "CREDIT_CARD" && offer.cardType === "CREDIT") return true;
      if (paymentMethod === "DEBIT_CARD" && offer.cardType === "DEBIT") return true;
      return false;
    });
  }, [cardOffers, paymentMethod]);

  // Clear selected card offer if payment method switches away from eligible card
  useEffect(() => {
    if (!eligibleCardOffers.some((o) => o.id === selectedCardOfferId)) {
      setSelectedCardOfferId("");
    }
  }, [eligibleCardOffers, selectedCardOfferId]);

  // Keep promo preview synced when cart subtotal changes
  useEffect(() => {
    if (appliedPromo && subtotalCents > 0) {
      apiRequest<{
        promotion: { code: string; title: string };
        discountCents: number;
      }>("/promotions/validate", {
        method: "POST",
        body: { code: appliedPromo.code, subtotalCents },
      })
        .then((res) =>
          setAppliedPromo({
            code: res.promotion.code,
            title: res.promotion.title,
            discountCents: res.discountCents,
          })
        )
        .catch(() => setAppliedPromo(null));
    }
  }, [subtotalCents]); // eslint-disable-line react-hooks/exhaustive-deps

  const promoDiscountCents = appliedPromo ? appliedPromo.discountCents : 0;

  const selectedCardOffer = eligibleCardOffers.find((o) => o.id === selectedCardOfferId) ?? null;

  let cardOfferDiscountCents = 0;
  if (selectedCardOffer && subtotalCents >= selectedCardOffer.minOrderCents) {
    const remaining = Math.max(100, subtotalCents - promoDiscountCents);
    let raw =
      selectedCardOffer.discountType === "PERCENTAGE"
        ? Math.floor((remaining * selectedCardOffer.discountValue) / 100)
        : selectedCardOffer.discountValue;
    if (
      selectedCardOffer.discountType === "PERCENTAGE" &&
      selectedCardOffer.maxDiscountCents !== null
    ) {
      raw = Math.min(raw, selectedCardOffer.maxDiscountCents);
    }
    cardOfferDiscountCents = Math.min(Math.max(0, raw), Math.max(0, remaining - 100));
  }

  const deliveryFeeCents =
    deliveryZone === "KANDY_FREE"
      ? settings.kandyDeliveryFeeCents
      : deliveryZone === "OTHER_AREAS"
        ? settings.otherAreaDeliveryFeeCents
        : 0;

  const afterDiscountsCents = Math.max(
    100,
    subtotalCents - promoDiscountCents - cardOfferDiscountCents
  );
  const baseBeforePaymentFee = afterDiscountsCents + deliveryFeeCents;

  let paymentFeeCents = 0;
  if (paymentMethod === "COD") {
    paymentFeeCents = settings.codFeeCents;
  } else if (paymentMethod === "CREDIT_CARD") {
    paymentFeeCents = Math.round((baseBeforePaymentFee * settings.creditCardFeePercent) / 100);
  } else if (paymentMethod === "DEBIT_CARD") {
    paymentFeeCents = Math.round((baseBeforePaymentFee * settings.debitCardFeePercent) / 100);
  } else if (paymentMethod === "KOKO") {
    paymentFeeCents = Math.round((baseBeforePaymentFee * settings.kokoFeePercent) / 100);
  }

  const finalTotalCents = baseBeforePaymentFee + paymentFeeCents;

  if (!mounted) {
    return <div className="vision-glass h-64 animate-pulse rounded-3xl" />;
  }

  async function handleApplyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setApplyingPromo(true);
    setPromoError(null);
    try {
      const res = await apiRequest<{
        promotion: { code: string; title: string };
        discountCents: number;
      }>("/promotions/validate", {
        method: "POST",
        body: { code, subtotalCents },
      });
      setAppliedPromo({
        code: res.promotion.code,
        title: res.promotion.title,
        discountCents: res.discountCents,
      });
      setPromoInput("");
    } catch (err: unknown) {
      setPromoError(err instanceof Error ? err.message : "Invalid promo code");
    } finally {
      setApplyingPromo(false);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (items.length === 0) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<{ order: Order }>("/orders", {
        method: "POST",
        body: {
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          shippingName,
          shippingPhone,
          shippingAddress,
          shippingCity,
          deliveryZone,
          paymentMethod,
          ...(appliedPromo ? { promoCode: appliedPromo.code } : {}),
          ...(selectedCardOfferId && cardOfferDiscountCents > 0
            ? { cardOfferId: selectedCardOfferId }
            : {}),
        },
      });
      clearCart();
      router.push("/orders/" + res.order.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not place order");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="vision-glass mx-auto max-w-lg rounded-3xl px-8 py-16 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-sky-400/70" />
        <h1 className="mt-4 text-xl font-bold text-white">Your cart is empty</h1>
        <p className="mt-1 text-sm text-slate-400">Browse the catalog to add items to your cart.</p>
        <Link
          href="/shop"
          className="vision-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white"
        >
          Browse Products <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-3xl font-black tracking-tight text-white">Cart &amp; Checkout</h1>
        {currency === "USD" && (
          <p className="text-xs text-slate-400">
            Showing estimated USD (1 USD = Rs {settings.usdExchangeRate}). Orders settle in LKR.
          </p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Cart Items + Delivery Option + Payment Method */}
        <div className="space-y-6 lg:col-span-7">
          {/* Cart Items */}
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.productId}
                className="vision-glass flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center"
              >
                <Link
                  href={"/products/" + item.slug}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-white/5"
                >
                  <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                </Link>

                <div className="flex-1">
                  <Link
                    href={"/products/" + item.slug}
                    className="font-bold text-white hover:text-sky-400"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {formatPrice(item.priceCents)} each
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="flex items-center rounded-full border border-white/15 bg-white/5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="p-2 text-slate-300 hover:text-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.stock}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="p-2 text-slate-300 hover:text-white disabled:opacity-35"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="w-28 text-right text-sm font-bold text-sky-300">
                    {formatPrice(item.priceCents * item.quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Delivery Zone Selector */}
          <div className="vision-glass space-y-4 rounded-3xl p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Truck className="h-4 w-4 text-sky-400" />
              <span>1. Select Delivery Option</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  setDeliveryZone("KANDY_FREE");
                  if (!shippingCity || shippingCity === "Colombo") setShippingCity("Kandy");
                }}
                className={
                  "rounded-2xl border p-4 text-left transition-all " +
                  (deliveryZone === "KANDY_FREE"
                    ? "border-sky-400 bg-blue-500/15 ring-1 ring-sky-400/50"
                    : "border-white/10 bg-white/5 hover:border-white/25")
                }
              >
                <p className="text-xs font-bold text-white">Kandy &amp; Around</p>
                <p className="mt-1 text-sm font-black text-emerald-400">
                  {settings.kandyDeliveryFeeCents === 0
                    ? "FREE"
                    : formatPrice(settings.kandyDeliveryFeeCents)}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">
                  {settings.freeDeliveryAreas}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryZone("OTHER_AREAS")}
                className={
                  "rounded-2xl border p-4 text-left transition-all " +
                  (deliveryZone === "OTHER_AREAS"
                    ? "border-sky-400 bg-blue-500/15 ring-1 ring-sky-400/50"
                    : "border-white/10 bg-white/5 hover:border-white/25")
                }
              >
                <p className="text-xs font-bold text-white">Other Areas (Islandwide)</p>
                <p className="mt-1 text-sm font-black text-sky-300">
                  {settings.otherAreaDeliveryFeeCents === 0
                    ? "FREE"
                    : formatPrice(settings.otherAreaDeliveryFeeCents)}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">2 - 4 working days courier</p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryZone("STORE_PICKUP")}
                className={
                  "rounded-2xl border p-4 text-left transition-all " +
                  (deliveryZone === "STORE_PICKUP"
                    ? "border-sky-400 bg-blue-500/15 ring-1 ring-sky-400/50"
                    : "border-white/10 bg-white/5 hover:border-white/25")
                }
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Store className="h-3.5 w-3.5 text-sky-400" />
                  <span>Store Pickup</span>
                </div>
                <p className="mt-1 text-sm font-black text-emerald-400">FREE</p>
                <p className="mt-1 text-[11px] text-slate-400">Collect directly at showroom</p>
              </button>
            </div>
          </div>

          {/* Payment Method Selector + Card Offers */}
          <div className="vision-glass space-y-4 rounded-3xl p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <CreditCard className="h-4 w-4 text-sky-400" />
              <span>2. Select Payment Method</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("COD")}
                className={
                  "rounded-2xl border p-4 text-left transition-all " +
                  (paymentMethod === "COD"
                    ? "border-sky-400 bg-blue-500/15 ring-1 ring-sky-400/50"
                    : "border-white/10 bg-white/5 hover:border-white/25")
                }
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                    <Banknote className="h-4 w-4 text-emerald-400" />
                    Cash on Delivery
                  </span>
                  <span className="text-[11px] font-bold text-slate-300">
                    {settings.codFeeCents > 0 ? "+" + formatPrice(settings.codFeeCents) : "No extra fee"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Pay cash when parcel arrives</p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("CREDIT_CARD")}
                className={
                  "rounded-2xl border p-4 text-left transition-all " +
                  (paymentMethod === "CREDIT_CARD"
                    ? "border-sky-400 bg-blue-500/15 ring-1 ring-sky-400/50"
                    : "border-white/10 bg-white/5 hover:border-white/25")
                }
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                    <CreditCard className="h-4 w-4 text-sky-400" />
                    Credit Card
                  </span>
                  <span className="text-[11px] font-bold text-amber-300">
                    {settings.creditCardFeePercent > 0
                      ? "+" + settings.creditCardFeePercent + "% fee"
                      : "0% fee"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Visa / Mastercard + Bank Offers</p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("DEBIT_CARD")}
                className={
                  "rounded-2xl border p-4 text-left transition-all " +
                  (paymentMethod === "DEBIT_CARD"
                    ? "border-sky-400 bg-blue-500/15 ring-1 ring-sky-400/50"
                    : "border-white/10 bg-white/5 hover:border-white/25")
                }
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                    <CreditCard className="h-4 w-4 text-indigo-400" />
                    Debit Card
                  </span>
                  <span className="text-[11px] font-bold text-amber-300">
                    {settings.debitCardFeePercent > 0
                      ? "+" + settings.debitCardFeePercent + "% fee"
                      : "0% fee"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Local Debit Cards + Bank Offers</p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("KOKO")}
                className={
                  "rounded-2xl border p-4 text-left transition-all " +
                  (paymentMethod === "KOKO"
                    ? "border-sky-400 bg-blue-500/15 ring-1 ring-sky-400/50"
                    : "border-white/10 bg-white/5 hover:border-white/25")
                }
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                    <Sparkles className="h-4 w-4 text-fuchsia-400" />
                    Koko Pay (3x)
                  </span>
                  <span className="text-[11px] font-bold text-amber-300">
                    {settings.kokoFeePercent > 0
                      ? "+" + settings.kokoFeePercent + "% fee"
                      : "0% fee"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Pay in 3 x {formatInstallmentPrice(finalTotalCents, 3)}
                </p>
              </button>
            </div>

            {/* Eligible Bank Card Offers Selector (shown for Credit / Debit Card) */}
            {(paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD") &&
              eligibleCardOffers.length > 0 && (
                <div className="space-y-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/8 p-4">
                  <p className="text-xs font-bold text-emerald-300">
                    Available {paymentMethod === "CREDIT_CARD" ? "Credit" : "Debit"} Card Offers
                  </p>
                  <div className="space-y-2">
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
                      <input
                        type="radio"
                        name="cardOffer"
                        checked={selectedCardOfferId === ""}
                        onChange={() => setSelectedCardOfferId("")}
                        className="accent-emerald-500"
                      />
                      <span>No card offer</span>
                    </label>
                    {eligibleCardOffers.map((offer) => {
                      const meetsMin = subtotalCents >= offer.minOrderCents;
                      const label =
                        offer.discountType === "PERCENTAGE"
                          ? offer.discountValue + "% OFF"
                          : formatPrice(offer.discountValue) + " OFF";
                      return (
                        <label
                          key={offer.id}
                          className={
                            "flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs " +
                            (selectedCardOfferId === offer.id
                              ? "border-emerald-400 bg-emerald-500/15 text-white"
                              : "border-white/10 bg-white/5 text-slate-200") +
                            (!meetsMin ? " opacity-50 cursor-not-allowed" : "")
                          }
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name="cardOffer"
                              disabled={!meetsMin}
                              checked={selectedCardOfferId === offer.id}
                              onChange={() => setSelectedCardOfferId(offer.id)}
                              className="accent-emerald-500"
                            />
                            <div>
                              <p className="font-bold">
                                {offer.bankName} - {offer.title}
                              </p>
                              {!meetsMin && (
                                <p className="text-[10px] text-amber-300">
                                  Min order {formatPrice(offer.minOrderCents)} required
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                            {label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
          </div>
        </div>

        {/* Right: Order Summary, Promo Code & Shipping Form */}
        <div className="vision-glass h-fit rounded-3xl p-6 lg:col-span-5">
          <h2 className="text-lg font-bold text-white">Order Summary</h2>

          {/* Promo Code Input */}
          <div className="mt-4 space-y-2 border-b border-white/10 pb-4">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Tag className="h-3.5 w-3.5 text-sky-400" />
              Promotional Code
            </label>
            {appliedPromo ? (
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-300 ring-1 ring-emerald-400/30">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-mono font-bold">{appliedPromo.code}</p>
                    <p className="text-[11px] opacity-85">{appliedPromo.title}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAppliedPromo(null)}
                  aria-label="Remove promo code"
                  className="rounded-full p-1 hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. SYNLON15)"
                  className="vision-input flex-1 rounded-xl px-3 py-2 font-mono text-xs uppercase"
                />
                <button
                  type="button"
                  disabled={applyingPromo || !promoInput.trim()}
                  onClick={() => void handleApplyPromo()}
                  className="vision-btn-glass rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-40"
                >
                  {applyingPromo ? "..." : "Apply"}
                </button>
              </div>
            )}
            {promoError && <p className="text-xs text-rose-400">{promoError}</p>}
          </div>

          {/* Live Price Breakdown */}
          <div className="mt-4 space-y-2 border-b border-white/10 pb-4 text-xs sm:text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span>{formatPrice(subtotalCents)}</span>
            </div>

            {appliedPromo && (
              <div className="flex justify-between font-semibold text-emerald-400">
                <span>Promo ({appliedPromo.code})</span>
                <span>-{formatPrice(promoDiscountCents)}</span>
              </div>
            )}

            {selectedCardOffer && cardOfferDiscountCents > 0 && (
              <div className="flex justify-between font-semibold text-emerald-400">
                <span>Card Offer ({selectedCardOffer.bankName})</span>
                <span>-{formatPrice(cardOfferDiscountCents)}</span>
              </div>
            )}

            <div className="flex justify-between text-slate-300">
              <span>
                Delivery (
                {deliveryZone === "KANDY_FREE"
                  ? "Kandy & Around"
                  : deliveryZone === "OTHER_AREAS"
                    ? "Other Areas"
                    : "Store Pickup"}
                )
              </span>
              <span className={deliveryFeeCents === 0 ? "font-bold text-emerald-400" : ""}>
                {deliveryFeeCents === 0 ? "FREE" : formatPrice(deliveryFeeCents)}
              </span>
            </div>

            {paymentFeeCents > 0 && (
              <div className="flex justify-between text-amber-300">
                <span>
                  {paymentMethod === "KOKO"
                    ? "Koko Service Fee (" + settings.kokoFeePercent + "%)"
                    : paymentMethod === "CREDIT_CARD"
                      ? "Credit Card Fee (" + settings.creditCardFeePercent + "%)"
                      : paymentMethod === "DEBIT_CARD"
                        ? "Debit Card Fee (" + settings.debitCardFeePercent + "%)"
                        : "COD Handling Fee"}
                </span>
                <span>+{formatPrice(paymentFeeCents)}</span>
              </div>
            )}

            <div className="flex justify-between pt-2 text-base font-black text-white">
              <span>Total</span>
              <span>{formatPrice(finalTotalCents)}</span>
            </div>

            {paymentMethod === "KOKO" && (
              <p className="text-right text-[11px] text-sky-300">
                3 instalments of {formatInstallmentPrice(finalTotalCents, 3)}
              </p>
            )}
          </div>

          {!user ? (
            <div className="mt-5 space-y-3">
              <p className="text-xs text-slate-400">Sign in or create an account to place your order.</p>
              <Link
                href="/login"
                className="vision-btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white"
              >
                Sign In to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleCheckout} className="mt-5 space-y-3.5">
              {error && (
                <div className="flex items-start gap-2 rounded-2xl bg-rose-500/15 p-3 text-xs text-rose-300 ring-1 ring-rose-500/30">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-200">Recipient Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                  className="vision-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+94 77 123 4567"
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  className="vision-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Delivery Address
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  placeholder="House no, street, town"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="vision-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">City</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="vision-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="vision-btn-primary mt-2 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {submitting
                  ? "Placing Order..."
                  : paymentMethod === "COD"
                    ? "Confirm Cash on Delivery Order"
                    : "Place Order & Proceed to Pay"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}