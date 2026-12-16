import crypto from "node:crypto";
import { prisma } from "../../config/prisma.js";
import type { OrderStatus, Prisma, Role } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/appError.js";
import type { CreateOrderInput, ListOrdersQuery } from "./order.schema.js";

const orderSelect = {
  id: true,
  orderNumber: true,
  userId: true,
  status: true,
  totalCents: true,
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
  return `SYN-${datePart}-${randomPart}`;
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  // Merge duplicate productIds so stock checks cannot be bypassed
  const qtyByProduct = new Map<string, number>();
  for (const item of input.items) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
  }
  const productIds = Array.from(qtyByProduct.keys());

  return prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      select: { id: true, name: true, priceCents: true, stock: true },
    });

    if (products.length !== productIds.length) {
      throw new AppError(400, "One or more products are unavailable", "PRODUCT_UNAVAILABLE");
    }

    const productMap = new Map(products.map((p) => [p.id, p]));
    let totalCents = 0;
    const orderItemsData: {
      productId: string;
      quantity: number;
      unitPriceCentsSnap: number;
    }[] = [];

    // Atomic conditional stock decrement per item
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
          `Insufficient stock for "${product.name}" (available: ${product.stock})`,
          "INSUFFICIENT_STOCK"
        );
      }

      totalCents += product.priceCents * quantity;
      orderItemsData.push({
        productId,
        quantity,
        unitPriceCentsSnap: product.priceCents,
      });
    }

    return tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        status: "PENDING",
        totalCents,
        paymentProvider: "PAYHERE",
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

  // Server-side ownership check (prevent IDOR)
  if (requesterRole !== "ADMIN" && order.userId !== requesterId) {
    throw new AppError(403, "You do not have access to this order", "FORBIDDEN");
  }

  return order;
}

export async function cancelAndRestoreStock(orderId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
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