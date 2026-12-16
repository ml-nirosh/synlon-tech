// Promo code routes: public banner list, checkout code preview (/validate), and admin CRUD.

import { Router, type NextFunction, type Request, type Response } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import {
  createPromotionSchema,
  promoIdParamSchema,
  updatePromotionSchema,
  validatePromoSchema,
} from "./promotion.schema.js";
import {
  createPromotion,
  deletePromotion,
  listActiveBannerPromotions,
  listAdminPromotions,
  updatePromotion,
  validatePromotionPreview,
} from "./promotion.service.js";

export const promotionRouter = Router();

// Public routes
promotionRouter.get("/active", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const promotions = await listActiveBannerPromotions();
    res.status(200).json({ promotions });
  } catch (err) {
    next(err);
  }
});

promotionRouter.post("/validate", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, subtotalCents } = validatePromoSchema.parse(req.body);
    const result = await validatePromotionPreview(code, subtotalCents);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// Admin management routes
promotionRouter.get(
  "/admin/all",
  requireAuth,
  requireRole("ADMIN"),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const promotions = await listAdminPromotions();
      res.status(200).json({ promotions });
    } catch (err) {
      next(err);
    }
  }
);

promotionRouter.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = createPromotionSchema.parse(req.body);
      const promotion = await createPromotion(input);
      res.status(201).json({ promotion });
    } catch (err) {
      next(err);
    }
  }
);

promotionRouter.patch(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = promoIdParamSchema.parse(req.params);
      const input = updatePromotionSchema.parse(req.body);
      const promotion = await updatePromotion(id, input);
      res.status(200).json({ promotion });
    } catch (err) {
      next(err);
    }
  }
);

promotionRouter.delete(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = promoIdParamSchema.parse(req.params);
      await deletePromotion(id);
      res.status(200).json({ message: "Promotion deleted" });
    } catch (err) {
      next(err);
    }
  }
);