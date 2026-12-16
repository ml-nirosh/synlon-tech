// Product review endpoints: public ratings list, logged-in customer review submit/update,
// and admin routes to post official store replies or remove spam reviews.

import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import { AppError } from "../../utils/appError.js";

export const reviewRouter = Router();

const productIdParamSchema = z.object({
  productId: z.string().trim().min(1).max(64),
});

const reviewIdParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

const createReviewSchema = z
  .object({
    productId: z.string().trim().min(1).max(64),
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().max(120).optional(),
    comment: z.string().trim().min(3, "Review comment is too short").max(1200),
  })
  .strict();

const replyReviewSchema = z
  .object({
    adminReply: z.string().trim().max(1200).nullable(),
  })
  .strict();

const reviewSelect = {
  id: true,
  productId: true,
  userId: true,
  rating: true,
  title: true,
  comment: true,
  adminReply: true,
  repliedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: { id: true, name: true, email: true },
  },
  product: {
    select: { id: true, name: true, slug: true, sku: true },
  },
} as const;

reviewRouter.get(
  "/product/:productId",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { productId } = productIdParamSchema.parse(req.params);
      const [reviews, agg] = await Promise.all([
        prisma.productReview.findMany({
          where: { productId },
          select: {
            id: true,
            productId: true,
            rating: true,
            title: true,
            comment: true,
            adminReply: true,
            repliedAt: true,
            createdAt: true,
            user: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 50,
        }),
        prisma.productReview.aggregate({
          where: { productId },
          _avg: { rating: true },
          _count: { id: true },
        }),
      ]);

      res.status(200).json({
        reviews,
        summary: {
          averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : 0,
          totalCount: agg._count.id,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

reviewRouter.post("/", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const input = createReviewSchema.parse(req.body);

    const product = await prisma.product.findFirst({
      where: { id: input.productId, isActive: true },
      select: { id: true },
    });
    if (!product) throw new AppError(404, "Product not found", "PRODUCT_NOT_FOUND");

    const review = await prisma.productReview.upsert({
      where: {
        productId_userId: {
          productId: input.productId,
          userId: req.user.id,
        },
      },
      update: {
        rating: input.rating,
        title: input.title || null,
        comment: input.comment,
      },
      create: {
        productId: input.productId,
        userId: req.user.id,
        rating: input.rating,
        title: input.title || null,
        comment: input.comment,
      },
      select: {
        id: true,
        productId: true,
        rating: true,
        title: true,
        comment: true,
        adminReply: true,
        repliedAt: true,
        createdAt: true,
        user: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({ review });
  } catch (err) {
    next(err);
  }
});

reviewRouter.get(
  "/admin/all",
  requireAuth,
  requireRole("ADMIN"),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const [reviews, unrepliedCount] = await Promise.all([
        prisma.productReview.findMany({
          select: reviewSelect,
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
        prisma.productReview.count({ where: { adminReply: null } }),
      ]);
      res.status(200).json({ reviews, unrepliedCount });
    } catch (err) {
      next(err);
    }
  }
);

reviewRouter.patch(
  "/:id/reply",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = reviewIdParamSchema.parse(req.params);
      const { adminReply } = replyReviewSchema.parse(req.body);

      const existing = await prisma.productReview.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Review not found", "REVIEW_NOT_FOUND");

      const cleanedReply = adminReply && adminReply.length > 0 ? adminReply : null;
      const review = await prisma.productReview.update({
        where: { id },
        data: {
          adminReply: cleanedReply,
          repliedAt: cleanedReply ? new Date() : null,
        },
        select: reviewSelect,
      });

      res.status(200).json({ review });
    } catch (err) {
      next(err);
    }
  }
);

reviewRouter.delete(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = reviewIdParamSchema.parse(req.params);
      const existing = await prisma.productReview.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Review not found", "REVIEW_NOT_FOUND");

      await prisma.productReview.delete({ where: { id } });
      res.status(200).json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);