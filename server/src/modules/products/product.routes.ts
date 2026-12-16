// Product catalog routes: public search/filter/detail endpoints and admin CRUD (create, edit, archive, permanent delete).

import { Router, type NextFunction, type Request, type Response } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import {
  createProductSchema,
  idParamSchema,
  listProductsQuerySchema,
  slugParamSchema,
  updateProductSchema,
} from "./product.schema.js";
import {
  createProduct,
  deactivateProduct,
  deleteProductPermanently,
  getProductBySlug,
  listProducts,
  updateProduct,
} from "./product.service.js";

export const productRouter = Router();

productRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = listProductsQuerySchema.parse(req.query);
    const result = await listProducts(query, false);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

productRouter.get(
  "/admin/all",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = listProductsQuerySchema.parse(req.query);
      const result = await listProducts(query, true);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
);

productRouter.get("/:slug", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { slug } = slugParamSchema.parse(req.params);
    const product = await getProductBySlug(slug);
    res.status(200).json({ product });
  } catch (err) {
    next(err);
  }
});

productRouter.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = createProductSchema.parse(req.body);
      const product = await createProduct(input);
      res.status(201).json({ product });
    } catch (err) {
      next(err);
    }
  }
);

productRouter.patch(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      const input = updateProductSchema.parse(req.body);
      const product = await updateProduct(id, input);
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  }
);

productRouter.delete(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      if (req.query.permanent === "true") {
        const result = await deleteProductPermanently(id);
        res.status(200).json(result);
        return;
      }
      const product = await deactivateProduct(id);
      res.status(200).json({ product });
    } catch (err) {
      next(err);
    }
  }
);