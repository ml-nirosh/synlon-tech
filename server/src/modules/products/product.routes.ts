import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import {
  handleCreateProduct,
  handleDeactivateProduct,
  handleGetProductBySlug,
  handleListAdminProducts,
  handleListPublicProducts,
  handleUpdateProduct,
} from "./product.controller.js";

export const productRouter = Router();

productRouter.get("/admin/all", requireAuth, requireRole("ADMIN"), handleListAdminProducts);
productRouter.get("/", handleListPublicProducts);
productRouter.get("/:slug", handleGetProductBySlug);
productRouter.post("/", requireAuth, requireRole("ADMIN"), handleCreateProduct);
productRouter.patch("/:id", requireAuth, requireRole("ADMIN"), handleUpdateProduct);
productRouter.delete("/:id", requireAuth, requireRole("ADMIN"), handleDeactivateProduct);