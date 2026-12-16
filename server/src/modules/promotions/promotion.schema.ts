// Zod schemas for creating, updating, and validating promotional voucher codes.

import { z } from "zod";

const promoCodeRegex = /^[A-Z0-9_-]{3,24}$/;

export const promoIdParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

export const createPromotionSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(promoCodeRegex, "Code must be 3-24 uppercase letters, numbers, _ or -"),
    title: z.string().trim().min(3, "Title is too short").max(100),
    description: z.string().trim().max(240).optional().nullable(),
    discountType: z.enum(["PERCENTAGE", "FIXED"]),
    discountValue: z.number().int().min(1),
    minOrderCents: z.number().int().min(0).default(0),
    maxDiscountCents: z.number().int().min(100).nullable().optional(),
    maxUses: z.number().int().min(1).max(100_000).nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().default(true),
    showOnBanner: z.boolean().default(true),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.discountType === "PERCENTAGE" && data.discountValue > 90) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "Percentage discount cannot exceed 90%",
      });
    }
    if (data.discountType === "FIXED" && data.discountValue < 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "Fixed discount must be at least Rs 1.00",
      });
    }
  });

export const updatePromotionSchema = z
  .object({
    title: z.string().trim().min(3).max(100).optional(),
    description: z.string().trim().max(240).nullable().optional(),
    minOrderCents: z.number().int().min(0).optional(),
    maxDiscountCents: z.number().int().min(100).nullable().optional(),
    maxUses: z.number().int().min(1).max(100_000).nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
    showOnBanner: z.boolean().optional(),
  })
  .strict();

export const validatePromoSchema = z
  .object({
    code: z.string().trim().toUpperCase().min(2).max(24),
    subtotalCents: z.number().int().min(100),
  })
  .strict();

export type CreatePromotionInput = z.infer<typeof createPromotionSchema>;
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;