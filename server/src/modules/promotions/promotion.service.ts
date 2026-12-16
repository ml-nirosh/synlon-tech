// Discount calculation and promo validation (expiry date, minimum order, max cap, usage limits).
// computePromoDiscount() is reused by both promo codes and bank card offers.

import { prisma } from "../../config/prisma.js";
import type { DiscountType } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/appError.js";
import type { CreatePromotionInput, UpdatePromotionInput } from "./promotion.schema.js";

const promotionSelect = {
  id: true,
  code: true,
  title: true,
  description: true,
  discountType: true,
  discountValue: true,
  minOrderCents: true,
  maxDiscountCents: true,
  maxUses: true,
  usedCount: true,
  startsAt: true,
  expiresAt: true,
  isActive: true,
  showOnBanner: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function computePromoDiscount(
  subtotalCents: number,
  promo: {
    discountType: DiscountType;
    discountValue: number;
    maxDiscountCents: number | null;
  }
): { discountCents: number; finalTotalCents: number } {
  let rawDiscount =
    promo.discountType === "PERCENTAGE"
      ? Math.floor((subtotalCents * promo.discountValue) / 100)
      : promo.discountValue;

  if (promo.discountType === "PERCENTAGE" && promo.maxDiscountCents !== null) {
    rawDiscount = Math.min(rawDiscount, promo.maxDiscountCents);
  }

  // Keep minimum Rs 1.00 payable so payment gateway never receives 0
  const maxAllowedDiscount = Math.max(0, subtotalCents - 100);
  const discountCents = Math.min(Math.max(0, rawDiscount), maxAllowedDiscount);
  const finalTotalCents = subtotalCents - discountCents;

  return { discountCents, finalTotalCents };
}

export async function listActiveBannerPromotions() {
  const now = new Date();
  const promos = await prisma.promotion.findMany({
    where: {
      isActive: true,
      showOnBanner: true,
      startsAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    select: promotionSelect,
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return promos.filter((p) => p.maxUses === null || p.usedCount < p.maxUses);
}

export async function validatePromotionPreview(code: string, subtotalCents: number) {
  const normalized = code.trim().toUpperCase();
  const promo = await prisma.promotion.findUnique({
    where: { code: normalized },
    select: promotionSelect,
  });

  if (!promo || !promo.isActive) {
    throw new AppError(404, "Promo code is invalid or inactive", "INVALID_PROMO");
  }

  const now = new Date();
  if (promo.startsAt > now) {
    throw new AppError(400, "This promotion has not started yet", "PROMO_NOT_STARTED");
  }
  if (promo.expiresAt && promo.expiresAt <= now) {
    throw new AppError(400, "This promo code has expired", "PROMO_EXPIRED");
  }
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
    throw new AppError(409, "This promo code has reached its usage limit", "PROMO_LIMIT_REACHED");
  }
  if (subtotalCents < promo.minOrderCents) {
    const minLkr = (promo.minOrderCents / 100).toLocaleString("en-LK", {
      minimumFractionDigits: 2,
    });
    throw new AppError(
      400,
      `Minimum order of Rs ${minLkr} required for code ${promo.code}`,
      "MIN_ORDER_NOT_MET"
    );
  }

  const { discountCents, finalTotalCents } = computePromoDiscount(subtotalCents, promo);
  return {
    promotion: {
      id: promo.id,
      code: promo.code,
      title: promo.title,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
    },
    subtotalCents,
    discountCents,
    finalTotalCents,
  };
}

export async function listAdminPromotions() {
  return prisma.promotion.findMany({
    select: promotionSelect,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function createPromotion(input: CreatePromotionInput) {
  return prisma.promotion.create({
    data: {
      code: input.code,
      title: input.title,
      description: input.description ?? null,
      discountType: input.discountType,
      discountValue: input.discountValue,
      minOrderCents: input.minOrderCents,
      maxDiscountCents: input.discountType === "PERCENTAGE" ? (input.maxDiscountCents ?? null) : null,
      maxUses: input.maxUses ?? null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      isActive: input.isActive,
      showOnBanner: input.showOnBanner,
    },
    select: promotionSelect,
  });
}

export async function updatePromotion(id: string, input: UpdatePromotionInput) {
  if (Object.keys(input).length === 0) {
    throw new AppError(400, "No fields provided to update", "EMPTY_UPDATE");
  }

  const existing = await prisma.promotion.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, "Promotion not found", "PROMOTION_NOT_FOUND");
  }

  return prisma.promotion.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.minOrderCents !== undefined ? { minOrderCents: input.minOrderCents } : {}),
      ...(input.maxDiscountCents !== undefined ? { maxDiscountCents: input.maxDiscountCents } : {}),
      ...(input.maxUses !== undefined ? { maxUses: input.maxUses } : {}),
      ...(input.expiresAt !== undefined
        ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
        : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.showOnBanner !== undefined ? { showOnBanner: input.showOnBanner } : {}),
    },
    select: promotionSelect,
  });
}

export async function deletePromotion(id: string) {
  const existing = await prisma.promotion.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError(404, "Promotion not found", "PROMOTION_NOT_FOUND");
  }

  await prisma.promotion.delete({ where: { id } });
  return { id };
}