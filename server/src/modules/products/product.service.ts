// Product database queries: pagination, search, category/price/deals filtering, update, soft delete, and safe permanent delete.
// Note: Permanent delete is blocked if the product is referenced in existing customer orders (use Archive instead).

import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/appError.js";
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from "./product.schema.js";

const productSelect = {
  id: true,
  sku: true,
  name: true,
  slug: true,
  description: true,
  priceCents: true,
  compareAtPriceCents: true,
  stock: true,
  images: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.ProductSelect;

function buildOrderBy(sort: ListProductsQuery["sort"]): Prisma.ProductOrderByWithRelationInput {
  switch (sort) {
    case "price_asc":
      return { priceCents: "asc" };
    case "price_desc":
      return { priceCents: "desc" };
    case "newest":
    default:
      return { createdAt: "desc" };
  }
}

export async function listProducts(query: ListProductsQuery, includeInactive = false) {
  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    throw new AppError(400, "minPrice cannot be greater than maxPrice", "INVALID_PRICE_RANGE");
  }

  const where: Prisma.ProductWhereInput = {};

  if (!includeInactive) where.isActive = true;
  if (query.category) where.category = { slug: query.category };
  if (query.deals) where.compareAtPriceCents = { not: null };

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
      { sku: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.priceCents = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice * 100 } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice * 100 } : {}),
    };
  }

  if (query.inStock) where.stock = { gt: 0 };

  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: productSelect,
      orderBy: buildOrderBy(query.sort),
      skip,
      take: query.limit,
    }),
    prisma.product.count({ where }),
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

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    select: productSelect,
  });

  if (!product) {
    throw new AppError(404, "Product not found", "PRODUCT_NOT_FOUND");
  }

  return product;
}

export async function createProduct(input: CreateProductInput) {
  if (
    input.compareAtPriceCents !== undefined &&
    input.compareAtPriceCents !== null &&
    input.compareAtPriceCents <= input.priceCents
  ) {
    throw new AppError(
      400,
      "Original (compare-at) price must be higher than the sale price",
      "INVALID_COMPARE_PRICE"
    );
  }

  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new AppError(400, "Selected category does not exist", "INVALID_CATEGORY");
  }

  return prisma.product.create({
    data: input,
    select: productSelect,
  });
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  if (Object.keys(input).length === 0) {
    throw new AppError(400, "No fields provided to update", "EMPTY_UPDATE");
  }

  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true, priceCents: true },
  });

  if (!existing) {
    throw new AppError(404, "Product not found", "PRODUCT_NOT_FOUND");
  }

  const effectivePrice = input.priceCents ?? existing.priceCents;
  if (
    input.compareAtPriceCents !== undefined &&
    input.compareAtPriceCents !== null &&
    input.compareAtPriceCents <= effectivePrice
  ) {
    throw new AppError(
      400,
      "Original (compare-at) price must be higher than the sale price",
      "INVALID_COMPARE_PRICE"
    );
  }

  if (input.categoryId) {
    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new AppError(400, "Selected category does not exist", "INVALID_CATEGORY");
    }
  }

  return prisma.product.update({
    where: { id },
    data: input,
    select: productSelect,
  });
}

export async function deactivateProduct(id: string) {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "Product not found", "PRODUCT_NOT_FOUND");
  }

  return prisma.product.update({
    where: { id },
    data: { isActive: false },
    select: { id: true, name: true, isActive: true },
  });
}

export async function deleteProductPermanently(id: string) {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true, name: true },
  });

  if (!existing) {
    throw new AppError(404, "Product not found", "PRODUCT_NOT_FOUND");
  }

  const linkedOrders = await prisma.orderItem.count({
    where: { productId: id },
  });

  if (linkedOrders > 0) {
    throw new AppError(
      409,
      "This product is linked to existing customer orders and cannot be permanently deleted. Use Archive instead to hide it.",
      "PRODUCT_HAS_ORDERS"
    );
  }

  await prisma.product.delete({ where: { id } });
  return { id: existing.id, name: existing.name, deleted: true };
}