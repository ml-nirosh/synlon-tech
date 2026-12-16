import { Router, type NextFunction, type Request, type Response } from "express";
import { prisma } from "../../config/prisma.js";

export const categoryRouter = Router();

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