// Order routes: customer order placement/history and admin order management + KPI stats.

import { Router } from "express";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import {
  handleCreateOrder,
  handleGetAdminStats,
  handleGetOrderById,
  handleListAllOrders,
  handleListMyOrders,
  handleUpdateOrderStatus,
} from "./order.controller.js";

export const orderRouter = Router();

orderRouter.get("/admin/stats", requireAuth, requireRole("ADMIN"), handleGetAdminStats);
orderRouter.get("/admin/all", requireAuth, requireRole("ADMIN"), handleListAllOrders);
orderRouter.get("/my", requireAuth, handleListMyOrders);
orderRouter.post("/", requireAuth, handleCreateOrder);
orderRouter.get("/:id", requireAuth, handleGetOrderById);
orderRouter.patch("/:id/status", requireAuth, requireRole("ADMIN"), handleUpdateOrderStatus);