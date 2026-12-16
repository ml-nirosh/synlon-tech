import type { NextFunction, Request, Response } from "express";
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
  getProductBySlug,
  listProducts,
  updateProduct,
} from "./product.service.js";

export async function handleListPublicProducts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listProductsQuerySchema.parse(req.query);
    const result = await listProducts(query, false);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleListAdminProducts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = listProductsQuerySchema.parse(req.query);
    const result = await listProducts(query, true);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleGetProductBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { slug } = slugParamSchema.parse(req.params);
    const product = await getProductBySlug(slug);
    res.status(200).json({ product });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateProduct(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createProductSchema.parse(req.body);
    const product = await createProduct(input);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateProduct(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = idParamSchema.parse(req.params);
    const input = updateProductSchema.parse(req.body);
    const product = await updateProduct(id, input);
    res.status(200).json({ product });
  } catch (err) {
    next(err);
  }
}

export async function handleDeactivateProduct(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = idParamSchema.parse(req.params);
    const product = await deactivateProduct(id);
    res.status(200).json({ message: "Product archived", product });
  } catch (err) {
    next(err);
  }
}