"use client";

// Full Admin Console (/admin) protected by ADMIN role check.
// Supports creating, editing, archiving, and permanently deleting products & categories,
// managing promo codes & bank card offers, updating orders, reading messages, replying to reviews, and editing store settings.

import {
  Archive,
  Box,
  CheckCircle2,
  CreditCard,
  DollarSign,
  FolderPlus,
  Mail,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings,
  ShieldAlert,
  Star,
  Tag,
  Trash2,
  Truck,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { apiRequest, formatLkr } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import type {
  AdminStats,
  CardOffer,
  CardType,
  Category,
  ContactMessage,
  DiscountType,
  Order,
  OrderStatus,
  Product,
  ProductReview,
  Promotion,
  StoreSetting,
} from "@/types";

const ORDER_STATUSES: OrderStatus[] = [
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

type AdminTab =
  | "products"
  | "promotions"
  | "orders"
  | "categories"
  | "messages"
  | "reviews"
  | "settings";

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminDashboardPage() {
  const { user, initialized } = useAuthStore();
  const { setSettings: syncGlobalSettings } = useSettingsStore();

  const [tab, setTab] = useState<AdminTab>("products");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [cardOffers, setCardOffers] = useState<CardOffer[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [unrepliedReviews, setUnrepliedReviews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Add / Edit Product Form State
  const [showAddForm, setShowAddForm] = useState(true);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [priceLkr, setPriceLkr] = useState("");
  const [compareAtLkr, setCompareAtLkr] = useState("");
  const [stock, setStock] = useState("10");
  const [imageUrl, setImageUrl] = useState("");
  const [categoryId, setCategoryId] = useState("");

  // Add / Edit Category Form State
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");

  // Add Promotion Form State
  const [promoCode, setPromoCode] = useState("");
  const [promoTitle, setPromoTitle] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [promoType, setPromoType] = useState<DiscountType>("PERCENTAGE");
  const [promoValue, setPromoValue] = useState("15");
  const [promoMinOrderLkr, setPromoMinOrderLkr] = useState("");
  const [promoMaxDiscountLkr, setPromoMaxDiscountLkr] = useState("");
  const [promoMaxUses, setPromoMaxUses] = useState("");
  const [promoExpiresAt, setPromoExpiresAt] = useState("");
  const [promoShowOnBanner, setPromoShowOnBanner] = useState(true);

  // Add Card Offer Form State
  const [offerBankName, setOfferBankName] = useState("");
  const [offerTitle, setOfferTitle] = useState("");
  const [offerCardType, setOfferCardType] = useState<CardType>("CREDIT");
  const [offerDiscountType, setOfferDiscountType] = useState<DiscountType>("PERCENTAGE");
  const [offerDiscountValue, setOfferDiscountValue] = useState("10");
  const [offerMinOrderLkr, setOfferMinOrderLkr] = useState("");
  const [offerMaxDiscountLkr, setOfferMaxDiscountLkr] = useState("");
  const [offerShowOnBanner, setOfferShowOnBanner] = useState(true);

  // Store Settings Form State
  const [storeName, setStoreName] = useState("SynlonTek");
  const [logoUrl, setLogoUrl] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [openingHours, setOpeningHours] = useState("");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("");

  // Currency, Delivery & Payment Fee Settings
  const [usdExchangeRate, setUsdExchangeRate] = useState("300");
  const [kandyDeliveryLkr, setKandyDeliveryLkr] = useState("0");
  const [otherAreaDeliveryLkr, setOtherAreaDeliveryLkr] = useState("400");
  const [freeDeliveryAreas, setFreeDeliveryAreas] = useState("");
  const [codFeeLkr, setCodFeeLkr] = useState("0");
  const [creditCardFeePercent, setCreditCardFeePercent] = useState("0");
  const [debitCardFeePercent, setDebitCardFeePercent] = useState("0");
  const [kokoFeePercent, setKokoFeePercent] = useState("10");

  // Review Replies & Message Notes
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [
        statsRes,
        ordersRes,
        productsRes,
        catsRes,
        promosRes,
        offersRes,
        msgsRes,
        revsRes,
        setRes,
      ] = await Promise.all([
        apiRequest<{ stats: AdminStats }>("/orders/admin/stats"),
        apiRequest<{ items: Order[] }>("/orders/admin/all?limit=30"),
        apiRequest<{ items: Product[] }>("/products/admin/all?limit=50"),
        apiRequest<{ categories: Category[] }>("/categories"),
        apiRequest<{ promotions: Promotion[] }>("/promotions/admin/all"),
        apiRequest<{ offers: CardOffer[] }>("/card-offers/admin/all"),
        apiRequest<{ messages: ContactMessage[]; unreadCount: number }>("/messages/admin/all"),
        apiRequest<{ reviews: ProductReview[]; unrepliedCount: number }>("/reviews/admin/all"),
        apiRequest<{ settings: StoreSetting }>("/settings"),
      ]);

      setStats(statsRes.stats);
      setOrders(ordersRes.items);
      setProducts(productsRes.items);
      setCategories(catsRes.categories);
      setPromotions(promosRes.promotions);
      setCardOffers(offersRes.offers);
      setMessages(msgsRes.messages);
      setUnreadMessages(msgsRes.unreadCount);
      setReviews(revsRes.reviews);
      setUnrepliedReviews(revsRes.unrepliedCount);

      const s = setRes.settings;
      setStoreName(s.storeName);
      setLogoUrl(s.logoUrl ?? "");
      setAddress(s.address);
      setPhone(s.phone);
      setEmail(s.email);
      setWhatsappNumber(s.whatsappNumber ?? "");
      setOpeningHours(s.openingHours);
      setMaintenanceMode(s.maintenanceMode);
      setMaintenanceMessage(s.maintenanceMessage);
      setUsdExchangeRate(String(s.usdExchangeRate));
      setKandyDeliveryLkr(String(s.kandyDeliveryFeeCents / 100));
      setOtherAreaDeliveryLkr(String(s.otherAreaDeliveryFeeCents / 100));
      setFreeDeliveryAreas(s.freeDeliveryAreas);
      setCodFeeLkr(String(s.codFeeCents / 100));
      setCreditCardFeePercent(String(s.creditCardFeePercent));
      setDebitCardFeePercent(String(s.debitCardFeePercent));
      setKokoFeePercent(String(s.kokoFeePercent));
      syncGlobalSettings(s);

      const nextReplyDrafts: Record<string, string> = {};
      for (const r of revsRes.reviews) nextReplyDrafts[r.id] = r.adminReply ?? "";
      setReplyDrafts(nextReplyDrafts);

      const nextNoteDrafts: Record<string, string> = {};
      for (const m of msgsRes.messages) nextNoteDrafts[m.id] = m.adminNote ?? "";
      setNoteDrafts(nextNoteDrafts);

      if (catsRes.categories[0] && !categoryId) {
        setCategoryId(catsRes.categories[0].id);
      }
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to load admin console",
      });
    } finally {
      setLoading(false);
    }
  }, [categoryId, syncGlobalSettings]);

  useEffect(() => {
    if (initialized && user?.role === "ADMIN") {
      void loadDashboard();
    } else if (initialized) {
      setLoading(false);
    }
  }, [initialized, user, loadDashboard]);

  function resetProductForm() {
    setEditingProductId(null);
    setSku("");
    setName("");
    setSlug("");
    setDescription("");
    setPriceLkr("");
    setCompareAtLkr("");
    setStock("10");
    setImageUrl("");
    if (categories[0]) setCategoryId(categories[0].id);
  }

  function startEditProduct(product: Product) {
    setEditingProductId(product.id);
    setSku(product.sku);
    setName(product.name);
    setSlug(product.slug);
    setDescription(product.description);
    setPriceLkr(String(product.priceCents / 100));
    setCompareAtLkr(
      product.compareAtPriceCents !== null ? String(product.compareAtPriceCents / 100) : ""
    );
    setStock(String(product.stock));
    setImageUrl(product.images.join(", "));
    setCategoryId(product.category.id);
    setShowAddForm(true);
    setBanner(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const images = imageUrl
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean);

      const payload = {
        sku,
        name,
        slug: slug || toSlug(name),
        description,
        priceCents: Math.round(Number(priceLkr) * 100),
        compareAtPriceCents: compareAtLkr ? Math.round(Number(compareAtLkr) * 100) : null,
        stock: Number(stock),
        images,
        categoryId,
      };

      if (editingProductId) {
        await apiRequest("/products/" + editingProductId, {
          method: "PATCH",
          body: payload,
        });
        setBanner({ type: "ok", text: "Product updated successfully!" });
      } else {
        await apiRequest("/products", {
          method: "POST",
          body: { ...payload, isActive: true },
        });
        setBanner({ type: "ok", text: "Product published to your storefront!" });
      }

      resetProductForm();
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save product",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickRestock(product: Product, delta: number) {
    const nextStock = Math.max(0, product.stock + delta);
    try {
      await apiRequest("/products/" + product.id, { method: "PATCH", body: { stock: nextStock } });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
      );
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Stock update failed" });
    }
  }

  async function handleToggleActive(product: Product) {
    setBanner(null);
    try {
      if (product.isActive) {
        await apiRequest("/products/" + product.id, { method: "DELETE" });
        setBanner({ type: "ok", text: "Product archived (hidden from store)." });
      } else {
        await apiRequest("/products/" + product.id, { method: "PATCH", body: { isActive: true } });
        setBanner({ type: "ok", text: "Product restored to store." });
      }
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Action failed" });
    }
  }

  async function handleDeleteProductPermanently(product: Product) {
    const ok = window.confirm(
      'Permanently delete "' +
        product.name +
        '"? This cannot be undone. (If it has existing orders, use Archive instead.)'
    );
    if (!ok) return;

    setBanner(null);
    try {
      await apiRequest("/products/" + product.id + "?permanent=true", { method: "DELETE" });
      if (editingProductId === product.id) resetProductForm();
      setBanner({ type: "ok", text: 'Product "' + product.name + '" permanently deleted.' });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Delete failed" });
    }
  }

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setBanner(null);
    try {
      await apiRequest("/orders/" + orderId + "/status", {
        method: "PATCH",
        body: { status: nextStatus },
      });
      setBanner({ type: "ok", text: "Order status updated to " + nextStatus + "." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Update failed" });
    }
  }

  async function handleCreatePromotion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const discountValue =
        promoType === "PERCENTAGE"
          ? Math.round(Number(promoValue))
          : Math.round(Number(promoValue) * 100);

      await apiRequest("/promotions", {
        method: "POST",
        body: {
          code: promoCode.trim().toUpperCase(),
          title: promoTitle.trim(),
          description: promoDesc.trim() || null,
          discountType: promoType,
          discountValue,
          minOrderCents: promoMinOrderLkr ? Math.round(Number(promoMinOrderLkr) * 100) : 0,
          maxDiscountCents:
            promoType === "PERCENTAGE" && promoMaxDiscountLkr
              ? Math.round(Number(promoMaxDiscountLkr) * 100)
              : null,
          maxUses: promoMaxUses ? Number(promoMaxUses) : null,
          expiresAt: promoExpiresAt ? new Date(promoExpiresAt).toISOString() : null,
          isActive: true,
          showOnBanner: promoShowOnBanner,
        },
      });
      setPromoCode("");
      setPromoTitle("");
      setPromoDesc("");
      setPromoValue("15");
      setPromoMinOrderLkr("");
      setPromoMaxDiscountLkr("");
      setPromoMaxUses("");
      setPromoExpiresAt("");
      setBanner({ type: "ok", text: "Promo code created!" });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not create promo code",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateCardOffer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const discountValue =
        offerDiscountType === "PERCENTAGE"
          ? Math.round(Number(offerDiscountValue))
          : Math.round(Number(offerDiscountValue) * 100);

      await apiRequest("/card-offers", {
        method: "POST",
        body: {
          bankName: offerBankName.trim(),
          title: offerTitle.trim(),
          cardType: offerCardType,
          discountType: offerDiscountType,
          discountValue,
          minOrderCents: offerMinOrderLkr ? Math.round(Number(offerMinOrderLkr) * 100) : 0,
          maxDiscountCents:
            offerDiscountType === "PERCENTAGE" && offerMaxDiscountLkr
              ? Math.round(Number(offerMaxDiscountLkr) * 100)
              : null,
          isActive: true,
          showOnBanner: offerShowOnBanner,
        },
      });
      setOfferBankName("");
      setOfferTitle("");
      setOfferDiscountValue("10");
      setOfferMinOrderLkr("");
      setOfferMaxDiscountLkr("");
      setBanner({ type: "ok", text: "Bank card offer published!" });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not create card offer",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCardOffer(offer: CardOffer, field: "isActive" | "showOnBanner") {
    try {
      await apiRequest("/card-offers/" + offer.id, {
        method: "PATCH",
        body: { [field]: !offer[field] },
      });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Update failed" });
    }
  }

  async function handleDeleteCardOffer(offerId: string) {
    try {
      await apiRequest("/card-offers/" + offerId, { method: "DELETE" });
      setBanner({ type: "ok", text: "Card offer deleted." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Delete failed" });
    }
  }

  async function handleTogglePromo(promo: Promotion, field: "isActive" | "showOnBanner") {
    try {
      await apiRequest("/promotions/" + promo.id, {
        method: "PATCH",
        body: { [field]: !promo[field] },
      });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Update failed" });
    }
  }

  async function handleDeletePromo(promoId: string) {
    try {
      await apiRequest("/promotions/" + promoId, { method: "DELETE" });
      setBanner({ type: "ok", text: "Promotion deleted." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Delete failed" });
    }
  }

  function startEditCategory(cat: Category) {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setBanner(null);
  }

  function resetCategoryForm() {
    setEditingCategoryId(null);
    setCatName("");
    setCatSlug("");
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const payload = { name: catName, slug: catSlug || toSlug(catName) };
      if (editingCategoryId) {
        await apiRequest("/categories/" + editingCategoryId, {
          method: "PATCH",
          body: payload,
        });
        setBanner({ type: "ok", text: "Category updated!" });
      } else {
        await apiRequest("/categories", {
          method: "POST",
          body: payload,
        });
        setBanner({ type: "ok", text: "New category created!" });
      }
      resetCategoryForm();
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save category",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCategory(cat: Category) {
    const ok = window.confirm('Delete category "' + cat.name + '"?');
    if (!ok) return;
    setBanner(null);
    try {
      await apiRequest("/categories/" + cat.id, { method: "DELETE" });
      if (editingCategoryId === cat.id) resetCategoryForm();
      setBanner({ type: "ok", text: 'Category "' + cat.name + '" deleted.' });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Delete failed" });
    }
  }

  async function handleUpdateMessage(
    msgId: string,
    body: { isRead?: boolean; adminNote?: string | null }
  ) {
    setBanner(null);
    try {
      await apiRequest("/messages/" + msgId, { method: "PATCH", body });
      setBanner({ type: "ok", text: "Message updated." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Update failed" });
    }
  }

  async function handleDeleteMessage(msgId: string) {
    setBanner(null);
    try {
      await apiRequest("/messages/" + msgId, { method: "DELETE" });
      setBanner({ type: "ok", text: "Message deleted." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Delete failed" });
    }
  }

  async function handleSaveReviewReply(reviewId: string) {
    setSaving(true);
    setBanner(null);
    try {
      const replyText = (replyDrafts[reviewId] ?? "").trim();
      await apiRequest("/reviews/" + reviewId + "/reply", {
        method: "PATCH",
        body: { adminReply: replyText || null },
      });
      setBanner({ type: "ok", text: "Review reply saved." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Reply failed" });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    setBanner(null);
    try {
      await apiRequest("/reviews/" + reviewId, { method: "DELETE" });
      setBanner({ type: "ok", text: "Review deleted." });
      await loadDashboard();
    } catch (err: unknown) {
      setBanner({ type: "err", text: err instanceof Error ? err.message : "Delete failed" });
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const res = await apiRequest<{ settings: StoreSetting }>("/settings", {
        method: "PATCH",
        body: {
          storeName,
          logoUrl: logoUrl.trim(),
          address,
          phone,
          email,
          whatsappNumber: whatsappNumber.trim(),
          openingHours,
          maintenanceMode,
          maintenanceMessage,
          usdExchangeRate: Number(usdExchangeRate),
          kandyDeliveryFeeCents: Math.round(Number(kandyDeliveryLkr) * 100),
          otherAreaDeliveryFeeCents: Math.round(Number(otherAreaDeliveryLkr) * 100),
          freeDeliveryAreas,
          codFeeCents: Math.round(Number(codFeeLkr) * 100),
          creditCardFeePercent: Number(creditCardFeePercent),
          debitCardFeePercent: Number(debitCardFeePercent),
          kokoFeePercent: Number(kokoFeePercent),
        },
      });
      syncGlobalSettings(res.settings);
      setBanner({
        type: "ok",
        text: "Store, currency, delivery & payment fee settings saved live!",
      });
    } catch (err: unknown) {
      setBanner({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save store settings",
      });
    } finally {
      setSaving(false);
    }
  }

  if (!initialized || loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="vision-glass h-28 animate-pulse rounded-3xl" />
          ))}
        </div>
        <div className="vision-glass h-72 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (user?.role !== "ADMIN") {
    return (
      <div className="vision-glass mx-auto max-w-md rounded-3xl p-10 text-center">
        <ShieldAlert className="mx-auto h-12 w-12 text-amber-400" />
        <h1 className="mt-3 text-xl font-bold text-white">Administrator Access Required</h1>
        <p className="mt-1 text-xs text-slate-400">
          Please sign in with your administrator credentials.
        </p>
        <Link
          href="/login"
          className="vision-btn-primary mt-5 inline-flex rounded-full px-6 py-2.5 text-xs font-bold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="vision-glass flex flex-wrap items-center justify-between gap-4 rounded-3xl px-6 py-5">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] text-sky-400 uppercase">
            Management Studio
          </p>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Admin Console
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Manage products, promo codes, card offers, delivery/payment fees, messages, and reviews.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="vision-btn-glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
        >
          <RefreshCw className="h-3.5 w-3.5 text-sky-400" />
          <span>Refresh</span>
        </button>
      </div>

      {banner && (
        <div
          className={
            "flex items-center gap-2.5 rounded-2xl px-4 py-3.5 text-xs font-semibold " +
            (banner.type === "ok"
              ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35"
              : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/35")
          }
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{banner.text}</span>
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="vision-glass rounded-3xl p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold tracking-wider uppercase">Paid Revenue</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/25">
                <DollarSign className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-xl font-black text-white sm:text-2xl">
              {formatLkr(stats.totalRevenueCents)}
            </p>
            <p className="mt-1 text-xs text-slate-400">{stats.paidOrdersCount} paid order(s)</p>
          </div>

          <div className="vision-glass rounded-3xl p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold tracking-wider uppercase">Orders</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/25">
                <Package className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-xl font-black text-white sm:text-2xl">{stats.totalOrders}</p>
            <p className="mt-1 text-xs text-amber-300">{stats.pendingOrders} pending</p>
          </div>

          <div className="vision-glass rounded-3xl p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold tracking-wider uppercase">Inbox Messages</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/25">
                <Mail className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-xl font-black text-white sm:text-2xl">{messages.length}</p>
            <p className="mt-1 text-xs text-sky-300">{unreadMessages} unread</p>
          </div>

          <div className="vision-glass rounded-3xl p-5">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold tracking-wider uppercase">Reviews</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25">
                <MessageSquare className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-xl font-black text-white sm:text-2xl">{reviews.length}</p>
            <p className="mt-1 text-xs text-amber-300">{unrepliedReviews} awaiting reply</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="vision-glass inline-flex flex-wrap gap-1.5 rounded-2xl p-1.5 sm:rounded-full">
          {(
            [
              { id: "products", label: "Products (" + products.length + ")" },
              {
                id: "promotions",
                label: "Offers & Promos (" + (promotions.length + cardOffers.length) + ")",
              },
              { id: "orders", label: "Orders (" + orders.length + ")" },
              { id: "categories", label: "Categories (" + categories.length + ")" },
              {
                id: "messages",
                label: "Messages" + (unreadMessages > 0 ? " (" + unreadMessages + ")" : ""),
              },
              {
                id: "reviews",
                label: "Reviews" + (unrepliedReviews > 0 ? " (" + unrepliedReviews + ")" : ""),
              },
              { id: "settings", label: "Store & Fees Settings" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                "rounded-full px-4 py-2 text-xs font-bold transition-all " +
                (tab === t.id
                  ? "vision-btn-primary text-white"
                  : "text-slate-300 hover:bg-white/10 hover:text-white")
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "products" && (
          <button
            type="button"
            onClick={() => {
              if (editingProductId) {
                resetProductForm();
              } else {
                setShowAddForm((v) => !v);
              }
            }}
            className="vision-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white"
          >
            {editingProductId ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>
              {editingProductId ? "Cancel Edit" : showAddForm ? "Hide Form" : "Add Product"}
            </span>
          </button>
        )}
      </div>

      {/* 1. PRODUCTS TAB */}
      {tab === "products" && (
        <div className="space-y-6">
          {showAddForm && (
            <form
              onSubmit={handleSaveProduct}
              className={
                "vision-glass grid gap-5 rounded-3xl p-6 sm:grid-cols-2 " +
                (editingProductId ? "ring-1 ring-sky-400/50" : "")
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 sm:col-span-2">
                <div className="flex items-center gap-2">
                  {editingProductId ? (
                    <Pencil className="h-4 w-4 text-sky-400" />
                  ) : (
                    <Box className="h-4 w-4 text-sky-400" />
                  )}
                  <h2 className="text-base font-bold text-white">
                    {editingProductId ? "Edit Product" : "Add New Product"}
                  </h2>
                </div>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="vision-btn-glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Cancel Edit</span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">SKU *</label>
                <input
                  type="text"
                  required
                  placeholder="SYN-PH-001"
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">Category *</label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm [&>option]:bg-[#0a1020]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">Product Name *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="AirPulse Pro ANC Earbuds"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingProductId) setSlug(toSlug(e.target.value));
                  }}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(toSlug(e.target.value))}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Selling Price (LKR) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  placeholder="14500"
                  value={priceLkr}
                  onChange={(e) => setPriceLkr(e.target.value)}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Original Price (LKR - optional for Sale badge)
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  placeholder="18000"
                  value={compareAtLkr}
                  onChange={(e) => setCompareAtLkr(e.target.value)}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">Stock *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  HTTPS Image URL(s) (comma-separated) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://images.unsplash.com/photo-..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-200">Description *</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  placeholder="Specs, warranty, and highlights..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 sm:col-span-2">
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="vision-btn-glass rounded-full px-6 py-3 text-xs font-bold"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="vision-btn-primary rounded-full px-8 py-3 text-xs font-bold text-white disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProductId
                      ? "Update Product"
                      : "Publish Product"}
                </button>
              </div>
            </form>
          )}

          <div className="vision-glass overflow-x-auto rounded-3xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/5 text-[11px] text-slate-300 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Price (LKR)</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {products.map((product) => (
                  <tr
                    key={product.id}
                    className={
                      "hover:bg-white/5 " +
                      (editingProductId === product.id ? "bg-blue-500/10" : "")
                    }
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-white">{product.name}</p>
                      <p className="font-mono text-xs text-slate-400">
                        {product.sku} &middot; {product.category.name}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-sky-300">{formatLkr(product.priceCents)}</p>
                      {product.compareAtPriceCents && (
                        <p className="text-xs text-slate-500 line-through">
                          {formatLkr(product.compareAtPriceCents)}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleQuickRestock(product, -1)}
                          className="vision-btn-glass rounded-lg px-2.5 py-1 text-xs font-bold"
                        >
                          -1
                        </button>
                        <span
                          className={
                            "min-w-8 text-center font-bold " +
                            (product.stock <= 5 ? "text-rose-400" : "text-white")
                          }
                        >
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleQuickRestock(product, 5)}
                          className="vision-btn-glass rounded-lg px-2.5 py-1 text-xs font-bold"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={
                          "rounded-full px-2.5 py-0.5 text-xs font-bold " +
                          (product.isActive
                            ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30"
                            : "bg-white/10 text-slate-400")
                        }
                      >
                        {product.isActive ? "Active" : "Archived"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditProduct(product)}
                          title="Edit product"
                          className="vision-btn-glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-sky-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(product)}
                          title={product.isActive ? "Archive product" : "Restore product"}
                          className="vision-btn-glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          <span>{product.isActive ? "Archive" : "Restore"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProductPermanently(product)}
                          title="Delete permanently"
                          aria-label={"Delete " + product.name}
                          className="rounded-full p-2 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-xs text-slate-400">
                      No products yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. PROMOTIONS & CREDIT/DEBIT CARD OFFERS TAB */}
      {tab === "promotions" && (
        <div className="space-y-8">
          <form
            onSubmit={handleCreateCardOffer}
            className="vision-glass grid gap-5 rounded-3xl p-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="flex items-center gap-2 border-b border-white/10 pb-3 text-base font-bold text-white sm:col-span-2 lg:col-span-3">
              <CreditCard className="h-4 w-4 text-emerald-400" />
              <span>Create Credit / Debit Card Bank Offer</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Bank / Card Network *
              </label>
              <input
                type="text"
                required
                placeholder="Commercial Bank / Sampath / HNB"
                value={offerBankName}
                onChange={(e) => setOfferBankName(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Offer Title *</label>
              <input
                type="text"
                required
                minLength={3}
                placeholder="Weekend 10% Card Discount"
                value={offerTitle}
                onChange={(e) => setOfferTitle(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Eligible Card Type</label>
              <select
                value={offerCardType}
                onChange={(e) => setOfferCardType(e.target.value as CardType)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm [&>option]:bg-[#0a1020]"
              >
                <option value="CREDIT">Credit Card Only</option>
                <option value="DEBIT">Debit Card Only</option>
                <option value="BOTH">Both Credit &amp; Debit Cards</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Discount Type</label>
              <select
                value={offerDiscountType}
                onChange={(e) => setOfferDiscountType(e.target.value as DiscountType)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm [&>option]:bg-[#0a1020]"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (LKR)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                {offerDiscountType === "PERCENTAGE" ? "Discount % (1-90) *" : "Discount LKR *"}
              </label>
              <input
                type="number"
                required
                min={1}
                max={offerDiscountType === "PERCENTAGE" ? 90 : undefined}
                value={offerDiscountValue}
                onChange={(e) => setOfferDiscountValue(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Min Order (LKR - optional)
              </label>
              <input
                type="number"
                min={0}
                placeholder="10000"
                value={offerMinOrderLkr}
                onChange={(e) => setOfferMinOrderLkr(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            {offerDiscountType === "PERCENTAGE" && (
              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Max Discount Cap (LKR - optional)
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="5000"
                  value={offerMaxDiscountLkr}
                  onChange={(e) => setOfferMaxDiscountLkr(e.target.value)}
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1 sm:col-span-2 lg:col-span-3">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 ring-1 ring-white/10">
                <input
                  type="checkbox"
                  checked={offerShowOnBanner}
                  onChange={(e) => setOfferShowOnBanner(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                Show on Home Page Banner
              </label>

              <button
                type="submit"
                disabled={saving}
                className="vision-btn-primary rounded-full px-8 py-3 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Publish Card Offer"}
              </button>
            </div>
          </form>

          <div className="vision-glass overflow-x-auto rounded-3xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/5 text-[11px] text-slate-300 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Bank &amp; Offer</th>
                  <th className="px-5 py-3.5">Card Type</th>
                  <th className="px-5 py-3.5">Discount</th>
                  <th className="px-5 py-3.5">Banner</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {cardOffers.map((offer) => (
                  <tr key={offer.id} className="hover:bg-white/5">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-white">{offer.bankName}</p>
                      <p className="text-xs text-slate-400">{offer.title}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-bold text-sky-300">{offer.cardType}</td>
                    <td className="px-5 py-3.5 font-bold text-emerald-300">
                      {offer.discountType === "PERCENTAGE"
                        ? offer.discountValue + "% OFF"
                        : formatLkr(offer.discountValue) + " OFF"}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleCardOffer(offer, "showOnBanner")}
                        className={
                          "rounded-full px-3 py-1 text-[11px] font-bold " +
                          (offer.showOnBanner
                            ? "bg-blue-500/20 text-sky-300 ring-1 ring-blue-400/35"
                            : "bg-white/5 text-slate-400")
                        }
                      >
                        {offer.showOnBanner ? "Visible" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleCardOffer(offer, "isActive")}
                        className={
                          "rounded-full px-3 py-1 text-[11px] font-bold " +
                          (offer.isActive
                            ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35"
                            : "bg-amber-500/15 text-amber-300")
                        }
                      >
                        {offer.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteCardOffer(offer.id)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {cardOffers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                      No credit/debit card offers yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <form
            onSubmit={handleCreatePromotion}
            className="vision-glass grid gap-5 rounded-3xl p-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div className="flex items-center gap-2 border-b border-white/10 pb-3 text-base font-bold text-white sm:col-span-2 lg:col-span-3">
              <Tag className="h-4 w-4 text-sky-400" />
              <span>Create Promotional / Voucher Code</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Promo Code *</label>
              <input
                type="text"
                required
                placeholder="SYNLON15"
                value={promoCode}
                onChange={(e) =>
                  setPromoCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
                }
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Title *</label>
              <input
                type="text"
                required
                minLength={3}
                placeholder="Holiday Tech Sale - 15% Off"
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Discount Type</label>
              <select
                value={promoType}
                onChange={(e) => setPromoType(e.target.value as DiscountType)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm [&>option]:bg-[#0a1020]"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (LKR)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                {promoType === "PERCENTAGE" ? "Percentage (1-90%) *" : "Discount (LKR) *"}
              </label>
              <input
                type="number"
                required
                min={1}
                max={promoType === "PERCENTAGE" ? 90 : undefined}
                value={promoValue}
                onChange={(e) => setPromoValue(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Min Order (LKR - optional)
              </label>
              <input
                type="number"
                min={0}
                value={promoMinOrderLkr}
                onChange={(e) => setPromoMinOrderLkr(e.target.value)}
                placeholder="5000"
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            {promoType === "PERCENTAGE" && (
              <div>
                <label className="block text-xs font-semibold text-slate-200">
                  Max Cap (LKR - optional)
                </label>
                <input
                  type="number"
                  min={1}
                  value={promoMaxDiscountLkr}
                  onChange={(e) => setPromoMaxDiscountLkr(e.target.value)}
                  placeholder="3000"
                  className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Usage Limit (optional)
              </label>
              <input
                type="number"
                min={1}
                value={promoMaxUses}
                onChange={(e) => setPromoMaxUses(e.target.value)}
                placeholder="100"
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Expiry Date (optional)
              </label>
              <input
                type="datetime-local"
                value={promoExpiresAt}
                onChange={(e) => setPromoExpiresAt(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-200">
                Description (optional)
              </label>
              <input
                type="text"
                value={promoDesc}
                onChange={(e) => setPromoDesc(e.target.value)}
                placeholder="Applies to orders over Rs 5,000"
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1 sm:col-span-2 lg:col-span-3">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 ring-1 ring-white/10">
                <input
                  type="checkbox"
                  checked={promoShowOnBanner}
                  onChange={(e) => setPromoShowOnBanner(e.target.checked)}
                  className="h-4 w-4 accent-blue-500"
                />
                Display on Home Page Banner
              </label>

              <button
                type="submit"
                disabled={saving}
                className="vision-btn-primary rounded-full px-8 py-3 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? "Creating..." : "Launch Promo Code"}
              </button>
            </div>
          </form>

          <div className="vision-glass overflow-x-auto rounded-3xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/5 text-[11px] text-slate-300 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Code &amp; Title</th>
                  <th className="px-5 py-3.5">Offer</th>
                  <th className="px-5 py-3.5">Usage</th>
                  <th className="px-5 py-3.5">Banner</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {promotions.map((promo) => (
                  <tr key={promo.id} className="hover:bg-white/5">
                    <td className="px-5 py-3.5">
                      <p className="font-mono font-extrabold text-sky-300">{promo.code}</p>
                      <p className="text-xs text-slate-300">{promo.title}</p>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-white">
                      {promo.discountType === "PERCENTAGE"
                        ? promo.discountValue + "% OFF"
                        : formatLkr(promo.discountValue) + " OFF"}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-300">
                      {promo.usedCount} / {promo.maxUses ?? "Unlimited"}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void handleTogglePromo(promo, "showOnBanner")}
                        className={
                          "rounded-full px-3 py-1 text-[11px] font-bold " +
                          (promo.showOnBanner
                            ? "bg-blue-500/20 text-sky-300 ring-1 ring-blue-400/35"
                            : "bg-white/5 text-slate-400")
                        }
                      >
                        {promo.showOnBanner ? "Visible" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => void handleTogglePromo(promo, "isActive")}
                        className={
                          "rounded-full px-3 py-1 text-[11px] font-bold " +
                          (promo.isActive
                            ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35"
                            : "bg-amber-500/15 text-amber-300")
                        }
                      >
                        {promo.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeletePromo(promo.id)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {promotions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                      No promo codes yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. ORDERS TAB */}
      {tab === "orders" && (
        <div className="vision-glass overflow-x-auto rounded-3xl">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-[11px] text-slate-300 uppercase">
              <tr>
                <th className="px-5 py-3.5">Order</th>
                <th className="px-5 py-3.5">Customer &amp; Delivery</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-white/5">
                  <td className="px-5 py-3.5">
                    <Link
                      href={"/orders/" + order.id}
                      className="font-mono font-bold text-white hover:text-sky-400"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-slate-400">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-white">{order.shippingName}</p>
                    <p className="text-xs text-slate-400">
                      {order.shippingCity} ({order.deliveryZone})
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-sky-300">
                    {order.paymentMethod}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-white">
                    {formatLkr(order.totalCents)}
                  </td>
                  <td className="px-5 py-3.5">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    {order.status === "CANCELLED" ? (
                      <span className="text-xs text-slate-500">Locked</span>
                    ) : (
                      <select
                        value={order.status}
                        onChange={(e) =>
                          void handleStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="vision-input rounded-xl px-3 py-1.5 text-xs font-semibold [&>option]:bg-[#0a1020]"
                      >
                        {order.status === "PENDING" && <option value="PENDING">PENDING</option>}
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-xs text-slate-400">
                    No customer orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. CATEGORIES TAB */}
      {tab === "categories" && (
        <div className="grid gap-6 md:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className={
              "vision-glass h-fit space-y-4 rounded-3xl p-6 md:col-span-5 " +
              (editingCategoryId ? "ring-1 ring-sky-400/50" : "")
            }
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 text-sm font-bold text-white">
              <div className="flex items-center gap-2">
                {editingCategoryId ? (
                  <Pencil className="h-4 w-4 text-sky-400" />
                ) : (
                  <FolderPlus className="h-4 w-4 text-sky-400" />
                )}
                <span>{editingCategoryId ? "Edit Category" : "Add New Category"}</span>
              </div>
              {editingCategoryId && (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200">Category Name *</label>
              <input
                type="text"
                required
                minLength={2}
                placeholder="Tablets"
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  if (!editingCategoryId) setCatSlug(toSlug(e.target.value));
                }}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-200">URL Slug *</label>
              <input
                type="text"
                required
                placeholder="tablets"
                value={catSlug}
                onChange={(e) => setCatSlug(toSlug(e.target.value))}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 font-mono text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="vision-btn-primary w-full rounded-full py-3 text-xs font-bold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : editingCategoryId ? "Update Category" : "Create Category"}
            </button>
          </form>

          <div className="vision-glass rounded-3xl p-6 md:col-span-7">
            <h2 className="border-b border-white/10 pb-3 text-sm font-bold text-white">
              Active Categories ({categories.length})
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className={
                    "flex items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 " +
                    (editingCategoryId === cat.id
                      ? "border-sky-400 bg-blue-500/15"
                      : "border-white/10 bg-white/5")
                  }
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{cat.name}</p>
                    <p className="truncate font-mono text-[11px] text-slate-400">
                      /{cat.slug} &middot; {cat.productCount ?? 0} item(s)
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditCategory(cat)}
                      title="Edit category"
                      className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-sky-300"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat)}
                      title="Delete category"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. MESSAGES TAB */}
      {tab === "messages" && (
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="vision-glass rounded-3xl py-14 text-center">
              <Mail className="mx-auto h-10 w-10 text-sky-400/60" />
              <p className="mt-3 text-sm font-bold text-white">No customer messages yet</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  "vision-glass space-y-4 rounded-3xl p-6 " +
                  (!msg.isRead ? "ring-1 ring-sky-400/50" : "")
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">{msg.name}</h3>
                      {!msg.isRead && (
                        <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-300 ring-1 ring-sky-400/40">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {msg.email}
                      {msg.phone ? " | " + msg.phone : ""} |{" "}
                      {new Date(msg.createdAt).toLocaleString()}
                    </p>
                    {msg.subject && (
                      <p className="mt-1 text-xs font-semibold text-sky-300">
                        Subject: {msg.subject}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={
                        "mailto:" +
                        msg.email +
                        "?subject=" +
                        encodeURIComponent("Re: " + (msg.subject || "Your inquiry at " + storeName))
                      }
                      className="vision-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Reply via Email</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleUpdateMessage(msg.id, { isRead: !msg.isRead })}
                      className="vision-btn-glass rounded-full px-3.5 py-1.5 text-xs font-semibold"
                    >
                      {msg.isRead ? "Mark Unread" : "Mark Read"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteMessage(msg.id)}
                      className="rounded-full p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-slate-200">
                  {msg.message}
                </p>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={noteDrafts[msg.id] ?? ""}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                    }
                    placeholder="Internal staff note..."
                    className="vision-input flex-1 rounded-xl px-3.5 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void handleUpdateMessage(msg.id, {
                        isRead: true,
                        adminNote: (noteDrafts[msg.id] ?? "").trim() || null,
                      })
                    }
                    className="vision-btn-glass rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 6. REVIEWS TAB */}
      {tab === "reviews" && (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="vision-glass rounded-3xl py-14 text-center">
              <MessageSquare className="mx-auto h-10 w-10 text-sky-400/60" />
              <p className="mt-3 text-sm font-bold text-white">No product reviews yet</p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="vision-glass space-y-4 rounded-3xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{rev.user.name}</span>
                      {rev.product && (
                        <Link
                          href={"/products/" + rev.product.slug}
                          className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300 ring-1 ring-blue-400/30"
                        >
                          {rev.product.name}
                        </Link>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={
                              "h-3.5 w-3.5 " +
                              (i < rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-600")
                            }
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(rev.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteReview(rev.id)}
                    className="rounded-full p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  {rev.title && <p className="text-xs font-bold text-white">{rev.title}</p>}
                  <p className="mt-1 text-xs text-slate-300">{rev.comment}</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <textarea
                    rows={2}
                    value={replyDrafts[rev.id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                    }
                    placeholder="Write official store reply..."
                    className="vision-input flex-1 rounded-xl px-4 py-2.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveReviewReply(rev.id)}
                    className="vision-btn-primary inline-flex h-fit items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{rev.adminReply ? "Update Reply" : "Post Reply"}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 7. STORE, CURRENCY, DELIVERY & PAYMENT FEES SETTINGS TAB */}
      {tab === "settings" && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="vision-glass grid gap-5 rounded-3xl p-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3 sm:col-span-2 lg:col-span-3">
              <Truck className="h-4 w-4 text-sky-400" />
              <h2 className="text-base font-bold text-white">
                Currency (USD/LKR), Delivery Fees &amp; Payment Charges
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                1 USD Exchange Rate (in LKR) *
              </label>
              <input
                type="number"
                required
                min={50}
                max={2000}
                step="0.01"
                value={usdExchangeRate}
                onChange={(e) => setUsdExchangeRate(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Kandy &amp; Around Delivery Fee (LKR) *
              </label>
              <input
                type="number"
                required
                min={0}
                step="1"
                value={kandyDeliveryLkr}
                onChange={(e) => setKandyDeliveryLkr(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Other Areas Delivery Fee (LKR) *
              </label>
              <input
                type="number"
                required
                min={0}
                step="1"
                value={otherAreaDeliveryLkr}
                onChange={(e) => setOtherAreaDeliveryLkr(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-200">
                Kandy Free Delivery Areas Label
              </label>
              <input
                type="text"
                required
                value={freeDeliveryAreas}
                onChange={(e) => setFreeDeliveryAreas(e.target.value)}
                placeholder="Kandy, Peradeniya, Katugastota, Kundasale, Digana"
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Cash on Delivery (COD) Extra Fee (LKR)
              </label>
              <input
                type="number"
                required
                min={0}
                step="1"
                value={codFeeLkr}
                onChange={(e) => setCodFeeLkr(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Credit Card Additional Fee (%)
              </label>
              <input
                type="number"
                required
                min={0}
                max={30}
                step="0.1"
                value={creditCardFeePercent}
                onChange={(e) => setCreditCardFeePercent(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Debit Card Additional Fee (%)
              </label>
              <input
                type="number"
                required
                min={0}
                max={30}
                step="0.1"
                value={debitCardFeePercent}
                onChange={(e) => setDebitCardFeePercent(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Koko Pay Additional Fee (%)
              </label>
              <input
                type="number"
                required
                min={0}
                max={30}
                step="0.1"
                value={kokoFeePercent}
                onChange={(e) => setKokoFeePercent(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="vision-glass grid gap-5 rounded-3xl p-6 sm:grid-cols-2">
            <div className="flex items-center gap-2 border-b border-white/10 pb-3 sm:col-span-2">
              <Settings className="h-4 w-4 text-sky-400" />
              <h2 className="text-base font-bold text-white">
                Shop Icon, Address, Contact &amp; Hours
              </h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Shop Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Shop Icon / Logo URL (HTTPS)
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://..."
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-200">Shop Address *</label>
              <input
                type="text"
                required
                minLength={5}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Phone *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                WhatsApp Number (optional)
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="+94771234567"
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Open &amp; Close Time *
              </label>
              <input
                type="text"
                required
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>
          </div>

          <div
            className={
              "vision-glass space-y-4 rounded-3xl p-6 " +
              (maintenanceMode ? "ring-1 ring-amber-400/50" : "")
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35">
                  <Wrench className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-white">Storefront Maintenance Mode</h2>
                  <p className="text-xs text-slate-400">
                    Pause public shopping while updating inventory. Admins remain signed in.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={maintenanceMode}
                onClick={() => setMaintenanceMode((v) => !v)}
                className={
                  "relative inline-flex h-8 w-16 items-center rounded-full transition-colors " +
                  (maintenanceMode ? "bg-amber-500" : "bg-white/15 ring-1 ring-white/20")
                }
              >
                <span
                  className={
                    "inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform " +
                    (maintenanceMode ? "translate-x-9" : "translate-x-1")
                  }
                />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200">
                Maintenance Notice
              </label>
              <textarea
                rows={2}
                required
                minLength={5}
                value={maintenanceMessage}
                onChange={(e) => setMaintenanceMessage(e.target.value)}
                className="vision-input mt-1.5 w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="vision-btn-primary inline-flex items-center gap-2 rounded-full px-8 py-3 text-xs font-bold text-white disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "Saving..." : "Save All Store Settings"}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}