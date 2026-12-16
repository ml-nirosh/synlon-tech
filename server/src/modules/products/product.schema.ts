// Zod schemas for product filters and admin create/update validation.
// All prices are validated in LKR cents (integer) and image URLs must be HTTPS.

import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const httpsUrlSchema = z
  .string()
  .url("Must be a valid URL")
  .refine((url) => url.startsWith("https://"), "Image URL must use HTTPS");

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  category: z.string().trim().min(1).max(100).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  inStock: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  deals: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
});

export const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(150),
});

export const idParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

const baseProductSchema = z.object({
  sku: z.string().trim().min(3).max(40).toUpperCase(),
  name: z.string().trim().min(3).max(140),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(slugRegex, "Slug must contain only lowercase letters, numbers, and hyphens")
    .max(150),
  description: z.string().trim().min(10).max(2000),
  priceCents: z.number().int().min(100, "Price must be at least Rs 1.00").max(100_000_000),
  compareAtPriceCents: z.number().int().min(100).max(100_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(100_000),
  images: z.array(httpsUrlSchema).min(1, "At least one image is required").max(6),
  categoryId: z.string().trim().min(1),
  isActive: z.boolean().default(true),
});

export const createProductSchema = baseProductSchema.strict();
export const updateProductSchema = baseProductSchema.partial().strict();

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;