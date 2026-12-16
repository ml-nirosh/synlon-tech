"use client";

// Product detail page: multi-image gallery, live stock & 3x instalment info, Add to Cart / Buy Now,
// live Customer Reviews (submit form + official store replies), FAQ accordion, and related items.

import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  MessageSquare,
  Minus,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { apiRequest, formatInstallment, formatLkr } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { useCartStore } from "@/store/useCartStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import type { Product, ProductReview } from "@/types";

const FAQS = [
  {
    q: "Is islandwide delivery available?",
    a: "Yes. Colombo and suburbs arrive in 1-2 working days and outstation orders in 2-5 working days.",
  },
  {
    q: "What payment methods are accepted?",
    a: "Visa, Mastercard, PayHere secure checkout, and instalment options.",
  },
  {
    q: "Does this include official warranty?",
    a: "Yes, every product ships factory-sealed with direct local replacement warranty.",
  },
];

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;
  const user = useAuthStore((s) => s.user);
  const addItem = useCartStore((s) => s.addItem);
  const settings = useSettingsStore((s) => s.settings);

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewSummary, setReviewSummary] = useState({ averageRating: 0, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadReviews = useCallback(async (productId: string) => {
    try {
      const res = await apiRequest<{
        reviews: ProductReview[];
        summary: { averageRating: number; totalCount: number };
      }>("/reviews/product/" + encodeURIComponent(productId));
      setReviews(res.reviews);
      setReviewSummary(res.summary);
    } catch {
      // Ignore transient review load error
    }
  }, []);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setSelectedImageIdx(0);

    apiRequest<{ product: Product }>("/products/" + encodeURIComponent(slug))
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        void loadReviews(res.product.id);
        return apiRequest<{ items: Product[] }>("/products?limit=5");
      })
      .then((rel) => {
        if (!active || !rel) return;
        setRelated(rel.items.filter((p) => p.slug !== slug).slice(0, 4));
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Product not found");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, loadReviews]);

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    setReviewFeedback(null);
    try {
      await apiRequest("/reviews", {
        method: "POST",
        body: {
          productId: product.id,
          rating,
          ...(reviewTitle.trim() ? { title: reviewTitle.trim() } : {}),
          comment: reviewComment.trim(),
        },
      });
      setReviewTitle("");
      setReviewComment("");
      setReviewFeedback({ type: "ok", text: "Thank you! Your review has been published." });
      await loadReviews(product.id);
    } catch (err: unknown) {
      setReviewFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not submit review",
      });
    } finally {
      setSubmittingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-8 md:grid-cols-2">
        <div className="vision-glass aspect-square animate-pulse rounded-3xl" />
        <div className="vision-glass h-96 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="vision-glass rounded-3xl p-10 text-center">
        <p className="text-lg font-bold text-white">{error ?? "Product not found"}</p>
        <Link
          href="/shop"
          className="vision-btn-primary mt-4 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Shop
        </Link>
      </div>
    );
  }

  const primaryImage =
    product.images[0] ??
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&q=80";
  const gallery = product.images.length > 0 ? product.images : [primaryImage];
  const activeImage = gallery[selectedImageIdx] ?? primaryImage;
  const outOfStock = product.stock <= 0;
  const hasSale =
    product.compareAtPriceCents !== null && product.compareAtPriceCents > product.priceCents;

  function handleAdd(openDrawerAfter: boolean) {
    if (!product || outOfStock) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        priceCents: product.priceCents,
        image: primaryImage,
        stock: product.stock,
      },
      qty,
      openDrawerAfter
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }

  return (
    <div className="space-y-12">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-sky-400">Home</Link>
        <span>/</span>
        <Link href={"/shop?category=" + product.category.slug} className="hover:text-sky-400">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="truncate text-white">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="vision-glass overflow-hidden rounded-3xl p-4">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#0c1222]">
              <Image
                src={activeImage}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 flex gap-2.5 overflow-x-auto">
                {gallery.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImageIdx(i)}
                    className={
                      "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 " +
                      (i === selectedImageIdx ? "border-sky-400" : "border-white/10 opacity-65")
                    }
                  >
                    <Image src={img} alt="Thumbnail" fill sizes="64px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {[
              { icon: Truck, text: "Free Delivery" },
              { icon: RotateCcw, text: "Easy Returns" },
              { icon: ShieldCheck, text: "Local Warranty" },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div
                  key={b.text}
                  className="vision-glass flex items-center justify-center gap-2 rounded-2xl px-3 py-3 text-xs font-semibold text-slate-200"
                >
                  <Icon className="h-4 w-4 text-sky-400" />
                  <span>{b.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="vision-glass flex flex-col space-y-5 rounded-3xl p-6 sm:p-8 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="rounded-full bg-blue-500/20 px-3 py-1 font-bold text-sky-300 ring-1 ring-blue-400/30">
              {product.category.name}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-400">
              <Star className="h-3.5 w-3.5 fill-amber-400" />
              {reviewSummary.totalCount > 0
                ? reviewSummary.averageRating + " (" + reviewSummary.totalCount + " reviews)"
                : "New Product"}
            </span>
            <span className="font-mono text-slate-400">SKU: {product.sku}</span>
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            {product.name}
          </h1>

          <p className="text-sm leading-relaxed text-slate-300">{product.description}</p>

          <div className="space-y-2 border-y border-white/10 py-4">
            <div className="flex items-baseline gap-3">
              <p className="text-3xl font-black text-white">{formatLkr(product.priceCents)}</p>
              {hasSale && (
                <p className="text-base text-slate-500 line-through">
                  {formatLkr(product.compareAtPriceCents!)}
                </p>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-slate-300">
              <CreditCard className="h-4 w-4 text-sky-400" />
              <span>
                or 3 x <strong className="text-white">{formatInstallment(product.priceCents)}</strong>{" "}
                instalments
              </span>
            </p>
            <p className={"text-xs font-bold " + (outOfStock ? "text-rose-400" : "text-emerald-400")}>
              {outOfStock ? "Out of stock" : "In stock (" + product.stock + " available)"}
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-full border border-white/15 bg-white/5">
                <button
                  type="button"
                  disabled={qty <= 1 || outOfStock}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-3 text-slate-300 hover:text-white disabled:opacity-35"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-white">{qty}</span>
                <button
                  type="button"
                  disabled={qty >= product.stock || outOfStock}
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  className="p-3 text-slate-300 hover:text-white disabled:opacity-35"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => handleAdd(true)}
                className={
                  "flex flex-1 items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold transition-all " +
                  (outOfStock
                    ? "cursor-not-allowed bg-white/10 text-slate-500"
                    : added
                      ? "bg-emerald-500 text-white"
                      : "vision-btn-primary text-white")
                }
              >
                {added ? <Check className="h-5 w-5" /> : <ShoppingBag className="h-5 w-5" />}
                <span>{outOfStock ? "Out of Stock" : added ? "Added to Cart" : "Add to Cart"}</span>
              </button>
            </div>

            {!outOfStock && (
              <button
                type="button"
                onClick={() => {
                  handleAdd(false);
                  router.push("/cart");
                }}
                className="vision-btn-glass w-full rounded-full py-3 text-sm font-bold text-white"
              >
                Buy It Now
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Customer Reviews + Official Store Replies */}
      <section className="vision-glass space-y-6 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-xl font-bold text-white">Customer Reviews</h2>
            <p className="text-xs text-slate-400">
              {reviewSummary.totalCount > 0
                ? "Average " + reviewSummary.averageRating + " / 5 from " + reviewSummary.totalCount + " review(s)"
                : "Be the first customer to review this product."}
            </p>
          </div>
          {reviewSummary.totalCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-4 py-1.5 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span>{reviewSummary.averageRating} / 5.0</span>
            </div>
          )}
        </div>

        {user ? (
          <form
            onSubmit={handleSubmitReview}
            className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-bold text-white">Write a Review</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setRating(starVal)}
                    aria-label={"Rate " + starVal + " stars"}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={
                        "h-5 w-5 " +
                        (starVal <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-600")
                      }
                    />
                  </button>
                ))}
              </div>
            </div>

            {reviewFeedback && (
              <div
                className={
                  "flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold " +
                  (reviewFeedback.type === "ok"
                    ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30"
                    : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30")
                }
              >
                {reviewFeedback.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{reviewFeedback.text}</span>
              </div>
            )}

            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Review headline (optional)"
              className="vision-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
            <textarea
              required
              minLength={3}
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your honest experience with this product..."
              className="vision-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingReview}
                className="vision-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submittingReview ? "Publishing..." : "Submit Review"}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-xs text-slate-300">
            <span>Sign in to write a verified review for this product.</span>
            <Link
              href="/login"
              className="vision-btn-glass rounded-full px-4 py-2 text-xs font-bold"
            >
              Sign In
            </Link>
          </div>
        )}

        {reviews.length > 0 && (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-white">{rev.user.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5">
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
                </div>

                {rev.title && <p className="text-sm font-bold text-slate-100">{rev.title}</p>}
                <p className="text-xs leading-relaxed text-slate-300">{rev.comment}</p>

                {rev.adminReply && (
                  <div className="ml-2 rounded-2xl border border-blue-400/25 bg-blue-500/10 p-4 sm:ml-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                        <MessageSquare className="h-3.5 w-3.5" />
                        Official Reply from {settings.storeName}
                      </span>
                      {rev.repliedAt && (
                        <span className="text-[10px] text-slate-400">
                          {new Date(rev.repliedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                      {rev.adminReply}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="vision-glass rounded-3xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-white">Frequently Asked Questions</h2>
        <div className="mt-4 space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-white/10 bg-white/5"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={
                      "h-4 w-4 shrink-0 text-sky-400 transition-transform " +
                      (isOpen ? "rotate-180" : "")
                    }
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-white/10 px-5 py-3 text-xs leading-relaxed text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-xl font-bold text-white sm:text-2xl">You May Also Like</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}