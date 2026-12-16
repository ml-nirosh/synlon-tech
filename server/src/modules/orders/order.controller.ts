import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/appError.js";
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from "./order.schema.js";
import {
  createOrder,
  getAdminStats,
  getOrderById,
  listAllOrders,
  listUserOrders,
  updateOrderStatus,
} from "./order.service.js";

export async function handleCreateOrder(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const input = createOrderSchema.parse(req.body);
    const order = await createOrder(req.user.id, input);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
}

export async function handleListMyOrders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const query = listOrdersQuerySchema.parse(req.query);
    const result = await listUserOrders(req.user.id, query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleListAllOrders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listOrdersQuerySchema.parse(req.query);
    const result = await listAllOrders(query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleGetOrderById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
    const { id } = orderIdParamSchema.parse(req.params);
    const order = await getOrderById(id, req.user.id, req.user.role);
    res.status(200).json({ order });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateOrderStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = orderIdParamSchema.parse(req.params);
    const { status } = updateOrderStatusSchema.parse(req.body);
    const order = await updateOrderStatus(id, status);
    res.status(200).json({ order });
  } catch (err) {
    next(err);
  }
}

export async function handleGetAdminStats(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await getAdminStats();
    res.status(200).json({ stats });
  } catch (err) {
    next(err);
  }
}