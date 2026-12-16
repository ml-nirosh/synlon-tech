// Core checkout and order lifecycle logic.
// Runs inside prisma.$transaction so stock deduction, promo limits, card offers,
// delivery fees, and payment surcharges are all verified on the server (never trusting client totals).
// Cancelling a PENDING order automatically restores product stock and promo usage.

import crypto from "node:crypto";
import { prisma } from "../../config/prisma.js";
import type { OrderStatus, Prisma, Role } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/appError.js";
import { computePromoDiscount } from "../promotions/promotion.service.js";
import type { CreateOrderInput, ListOrdersQuery } from "./order.schema.js";

const orderSelect = {
  id: true,
  orderNumber: true,
  userId: true,
  status: true,
  subtotalCents: true,
  discountCents: true,
  cardOfferDiscountCents: true,
  deliveryZone: true,
  deliveryFeeCents: true,
  paymentMethod: true,
  paymentFeeCents: true,
  totalCents: true,
  promoCode: true,
  cardOfferTitle: true,
  paymentProvider: true,
  paymentRef: true,
  shippingName: true,
  shippingPhone: true,
  shippingAddress: true,
  shippingCity: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: { id: true, name: true, email: true },
  },
  items: {
    select: {
      id: true,
      productId: true,
      quantity: true,
      unitPriceCentsSnap: true,
      product: {
        select: { id: true, sku: true, name: true, slug: true, images: true },
      },
    },
  },
} satisfies Prisma.OrderSelect;

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return "SYN-" + datePart + "-" + randomPart;
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  const qtyByProduct = new Map<string, number>();
  for (const item of input.items) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
  }
  const productIds = Array.from(qtyByProduct.keys());

  return prisma.$transaction(async (tx) => {
    const settings = await tx.storeSetting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });

    const products = await tx.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      select: { id: true, name: true, priceCents: true, stock: true },
    });

    if (products.length !== productIds.length) {
      throw new AppError(400, "One or more products are unavailable", "PRODUCT_UNAVAILABLE");
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    let subtotalCents = 0;
    const orderItemsData: {
      productId: string;
      quantity: number;
      unitPriceCentsSnap: number;
    }[] = [];

    for (const [productId, quantity] of qtyByProduct.entries()) {
      const product = productMap.get(productId);
      if (!product) {
        throw new AppError(400, "Product not found", "PRODUCT_UNAVAILABLE");
      }

      const updated = await tx.product.updateMany({
        where: { id: productId, isActive: true, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });

      if (updated.count === 0) {
        throw new AppError(
          409,
          "Insufficient stock for " + product.name + " (available: " + product.stock + ")",
          "INSUFFICIENT_STOCK"
        );
      }

      subtotalCents += product.priceCents * quantity;
      orderItemsData.push({
        productId,
        quantity,
        unitPriceCentsSnap: product.priceCents,
      });
    }

    // 1. Promo Code validation & atomic usage increment
    let discountCents = 0;
    let appliedPromoCode: string | null = null;
    let appliedPromotionId: string | null = null;

    if (input.promoCode) {
      const now = new Date();
      const promo = await tx.promotion.findUnique({ where: { code: input.promoCode } });

      if (!promo || !promo.isActive) {
        throw new AppError(400, "Promo code is invalid or inactive", "INVALID_PROMO");
      }
      if (promo.startsAt > now) {
        throw new AppError(400, "This promotion has not started yet", "PROMO_NOT_STARTED");
      }
      if (promo.expiresAt && promo.expiresAt <= now) {
        throw new AppError(400, "This promo code has expired", "PROMO_EXPIRED");
      }
      if (subtotalCents < promo.minOrderCents) {
        throw new AppError(400, "Order total does not meet promo minimum", "MIN_ORDER_NOT_MET");
      }

      if (promo.maxUses !== null) {
        const claimed = await tx.promotion.updateMany({
          where: { id: promo.id, isActive: true, usedCount: { lt: promo.maxUses } },
          data: { usedCount: { increment: 1 } },
        });
        if (claimed.count === 0) {
          throw new AppError(409, "Promo code usage limit reached", "PROMO_LIMIT_REACHED");
        }
      } else {
        await tx.promotion.update({
          where: { id: promo.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const calc = computePromoDiscount(subtotalCents, promo);
      discountCents = calc.discountCents;
      appliedPromoCode = promo.code;
      appliedPromotionId = promo.id;
    }

    // 2. Credit / Debit Card Offer validation
    let cardOfferDiscountCents = 0;
    let appliedCardOfferId: string | null = null;
    let appliedCardOfferTitle: string | null = null;

    if (input.cardOfferId) {
      if (input.paymentMethod !== "CREDIT_CARD" && input.paymentMethod !== "DEBIT_CARD") {
        throw new AppError(
          400,
          "Card offers apply only to Credit Card or Debit Card payments",
          "INVALID_PAYMENT_FOR_CARD_OFFER"
        );
      }

      const now = new Date();
      const offer = await tx.cardOffer.findUnique({ where: { id: input.cardOfferId } });
      if (!offer || !offer.isActive) {
        throw new AppError(400, "Selected card offer is no longer active", "INVALID_CARD_OFFER");
      }
      if (offer.expiresAt && offer.expiresAt <= now) {
        throw new AppError(400, "Selected card offer has expired", "CARD_OFFER_EXPIRED");
      }

      const eligibleCard =
        offer.cardType === "BOTH" ||
        (input.paymentMethod === "CREDIT_CARD" && offer.cardType === "CREDIT") ||
        (input.paymentMethod === "DEBIT_CARD" && offer.cardType === "DEBIT");

      if (!eligibleCard) {
        throw new AppError(
          400,
          "This offer is not valid for the selected card type",
          "CARD_TYPE_MISMATCH"
        );
      }

      if (subtotalCents < offer.minOrderCents) {
        throw new AppError(
          400,
          "Order subtotal does not meet the minimum amount for this card offer",
          "MIN_ORDER_NOT_MET"
        );
      }

      const remainingAfterPromo = Math.max(100, subtotalCents - discountCents);
      const calc = computePromoDiscount(remainingAfterPromo, offer);
      cardOfferDiscountCents = calc.discountCents;
      appliedCardOfferId = offer.id;
      appliedCardOfferTitle = offer.bankName + " - " + offer.title;
    }

    // 3. Server-side Delivery Fee (Kandy Free / Other Areas Rs 400 / Store Pickup)
    let deliveryFeeCents = 0;
    if (input.deliveryZone === "KANDY_FREE") {
      deliveryFeeCents = settings.kandyDeliveryFeeCents;
    } else if (input.deliveryZone === "OTHER_AREAS") {
      deliveryFeeCents = settings.otherAreaDeliveryFeeCents;
    }

    // 4. Server-side Payment Additional Fee (COD / Credit Card / Debit Card / Koko Pay)
    const afterDiscountsCents = Math.max(100, subtotalCents - discountCents - cardOfferDiscountCents);
    const baseBeforePaymentFee = afterDiscountsCents + deliveryFeeCents;

    let paymentFeeCents = 0;
    let paymentProvider = "PAYHERE";

    if (input.paymentMethod === "COD") {
      paymentFeeCents = settings.codFeeCents;
      paymentProvider = "COD";
    } else if (input.paymentMethod === "CREDIT_CARD") {
      paymentFeeCents = Math.round((baseBeforePaymentFee * settings.creditCardFeePercent) / 100);
      paymentProvider = "PAYHERE";
    } else if (input.paymentMethod === "DEBIT_CARD") {
      paymentFeeCents = Math.round((baseBeforePaymentFee * settings.debitCardFeePercent) / 100);
      paymentProvider = "PAYHERE";
    } else if (input.paymentMethod === "KOKO") {
      paymentFeeCents = Math.round((baseBeforePaymentFee * settings.kokoFeePercent) / 100);
      paymentProvider = "KOKO";
    }

    const totalCents = baseBeforePaymentFee + paymentFeeCents;

    return tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        status: "PENDING",
        subtotalCents,
        discountCents,
        cardOfferDiscountCents,
        deliveryZone: input.deliveryZone,
        deliveryFeeCents,
        paymentMethod: input.paymentMethod,
        paymentFeeCents,
        totalCents,
        promoCode: appliedPromoCode,
        promotionId: appliedPromotionId,
        cardOfferId: appliedCardOfferId,
        cardOfferTitle: appliedCardOfferTitle,
        paymentProvider,
        shippingName: input.shippingName,
        shippingPhone: input.shippingPhone,
        shippingAddress: input.shippingAddress,
        shippingCity: input.shippingCity,
        items: { create: orderItemsData },
      },
      select: orderSelect,
    });
  });
}

export async function listUserOrders(userId: string, query: ListOrdersQuery) {
  const where: Prisma.OrderWhereInput = {
    userId,
    ...(query.status ? { status: query.status } : {}),
  };
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: orderSelect,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function listAllOrders(query: ListOrdersQuery) {
  const where: Prisma.OrderWhereInput = query.status ? { status: query.status } : {};
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: orderSelect,
      orderBy: { createdAt: "desc" },
      skip,
      take: query.limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getOrderById(orderId: string, requesterId: string, requesterRole: Role) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: orderSelect,
  });

  if (!order) {
    throw new AppError(404, "Order not found", "ORDER_NOT_FOUND");
  }

  if (requesterRole !== "ADMIN" && order.userId !== requesterId) {
    throw new AppError(403, "You do not have access to this order", "FORBIDDEN");
  }

  return order;
}

export async function cancelAndRestoreStock(orderId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true, promotionId: true },
    });

    if (!existing || existing.status !== "PENDING") {
      return false;
    }

    const transitioned = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING" },
      data: { status: "CANCELLED" },
    });

    if (transitioned.count === 0) {
      return false;
    }

    const items = await tx.orderItem.findMany({
      where: { orderId },
      select: { productId: true, quantity: true },
    });

    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    if (existing.promotionId) {
      await tx.promotion.updateMany({
        where: { id: existing.promotionId, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
    }

    return true;
  });
}

export async function updateOrderStatus(orderId: string, nextStatus: OrderStatus) {
  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true },
  });

  if (!existing) {
    throw new AppError(404, "Order not found", "ORDER_NOT_FOUND");
  }

  if (existing.status === "CANCELLED") {
    throw new AppError(400, "Cannot update a cancelled order", "INVALID_STATUS_TRANSITION");
  }

  if (nextStatus === "CANCELLED" && existing.status === "PENDING") {
    await cancelAndRestoreStock(orderId);
  } else {
    await prisma.order.update({
      where: { id: orderId },
      data: { status: nextStatus },
    });
  }

  return prisma.order.findUnique({
    where: { id: orderId },
    select: orderSelect,
  });
}

export async function getAdminStats() {
  const [revenueAgg, totalOrders, pendingOrders, lowStockCount, totalProducts] = await Promise.all([
    prisma.order.aggregate({
      where: { status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } },
      _sum: { totalCents: true },
      _count: { id: true },
    }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.product.count({ where: { isActive: true, stock: { lte: 5 } } }),
    prisma.product.count({ where: { isActive: true } }),
  ]);

  return {
    totalRevenueCents: revenueAgg._sum.totalCents ?? 0,
    paidOrdersCount: revenueAgg._count.id,
    totalOrders,
    pendingOrders,
    lowStockCount,
    totalProducts,
  };
}