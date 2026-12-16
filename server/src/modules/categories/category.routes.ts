// Category endpoints: public GET list (with active product counts) and admin CRUD (create, edit, safe delete).

import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import { AppError } from "../../utils/appError.js";

export const categoryRouter = Router();

const idParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

const categoryBodySchema = z
  .object({
    name: z.string().trim().min(2, "Category name is too short").max(60),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers, and hyphens")
      .max(80),
  })
  .strict();

const updateCategorySchema = categoryBodySchema.partial().strict();

categoryRouter.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: {
          select: {
            products: { where: { isActive: true } },
          },
        },
      },
    });

    res.status(200).json({
      categories: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        productCount: cat._count.products,
      })),
    });
  } catch (err) {
    next(err);
  }
});

categoryRouter.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = categoryBodySchema.parse(req.body);
      const category = await prisma.category.create({
        data: input,
        select: { id: true, name: true, slug: true },
      });
      res.status(201).json({ category });
    } catch (err) {
      next(err);
    }
  }
);

categoryRouter.patch(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      const input = updateCategorySchema.parse(req.body);
      if (Object.keys(input).length === 0) {
        throw new AppError(400, "No fields provided to update", "EMPTY_UPDATE");
      }

      const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Category not found", "CATEGORY_NOT_FOUND");

      const category = await prisma.category.update({
        where: { id },
        data: input,
        select: { id: true, name: true, slug: true },
      });
      res.status(200).json({ category });
    } catch (err) {
      next(err);
    }
  }
);

categoryRouter.delete(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      const existing = await prisma.category.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Category not found", "CATEGORY_NOT_FOUND");

      const productCount = await prisma.product.count({ where: { categoryId: id } });
      if (productCount > 0) {
        throw new AppError(
          409,
          "Cannot delete a category that still has products. Move or delete those products first.",
          "CATEGORY_IN_USE"
        );
      }

      await prisma.category.delete({ where: { id } });
      res.status(200).json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);