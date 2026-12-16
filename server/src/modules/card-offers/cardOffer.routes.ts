// Bank Credit & Debit card offer routes.
// Public /active feeds the home banner & checkout selector; admin routes manage offers.

import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import { AppError } from "../../utils/appError.js";

export const cardOfferRouter = Router();

const idParamSchema = z.object({ id: z.string().trim().min(1).max(64) });

const createCardOfferSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    bankName: z.string().trim().min(2).max(80),
    cardType: z.enum(["CREDIT", "DEBIT", "BOTH"]),
    discountType: z.enum(["PERCENTAGE", "FIXED"]),
    discountValue: z.number().int().min(1),
    minOrderCents: z.number().int().min(0).default(0),
    maxDiscountCents: z.number().int().min(100).nullable().optional(),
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

const updateCardOfferSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    bankName: z.string().trim().min(2).max(80).optional(),
    cardType: z.enum(["CREDIT", "DEBIT", "BOTH"]).optional(),
    minOrderCents: z.number().int().min(0).optional(),
    maxDiscountCents: z.number().int().min(100).nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    isActive: z.boolean().optional(),
    showOnBanner: z.boolean().optional(),
  })
  .strict();

// Public active card offers
cardOfferRouter.get("/active", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const offers = await prisma.cardOffer.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    res.status(200).json({ offers });
  } catch (err) {
    next(err);
  }
});

// Admin list all card offers
cardOfferRouter.get(
  "/admin/all",
  requireAuth,
  requireRole("ADMIN"),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const offers = await prisma.cardOffer.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      res.status(200).json({ offers });
    } catch (err) {
      next(err);
    }
  }
);

cardOfferRouter.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = createCardOfferSchema.parse(req.body);
      const offer = await prisma.cardOffer.create({
        data: {
          title: input.title,
          bankName: input.bankName,
          cardType: input.cardType,
          discountType: input.discountType,
          discountValue: input.discountValue,
          minOrderCents: input.minOrderCents,
          maxDiscountCents:
            input.discountType === "PERCENTAGE" ? (input.maxDiscountCents ?? null) : null,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
          isActive: input.isActive,
          showOnBanner: input.showOnBanner,
        },
      });
      res.status(201).json({ offer });
    } catch (err) {
      next(err);
    }
  }
);

cardOfferRouter.patch(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      const input = updateCardOfferSchema.parse(req.body);
      const existing = await prisma.cardOffer.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Card offer not found", "CARD_OFFER_NOT_FOUND");

      const offer = await prisma.cardOffer.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.bankName !== undefined ? { bankName: input.bankName } : {}),
          ...(input.cardType !== undefined ? { cardType: input.cardType } : {}),
          ...(input.minOrderCents !== undefined ? { minOrderCents: input.minOrderCents } : {}),
          ...(input.maxDiscountCents !== undefined
            ? { maxDiscountCents: input.maxDiscountCents }
            : {}),
          ...(input.expiresAt !== undefined
            ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
            : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.showOnBanner !== undefined ? { showOnBanner: input.showOnBanner } : {}),
        },
      });
      res.status(200).json({ offer });
    } catch (err) {
      next(err);
    }
  }
);

cardOfferRouter.delete(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      const existing = await prisma.cardOffer.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Card offer not found", "CARD_OFFER_NOT_FOUND");

      await prisma.cardOffer.delete({ where: { id } });
      res.status(200).json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);