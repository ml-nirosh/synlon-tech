// Zod validation for checkout payloads (cart items, shipping info, delivery zone, payment method).

import { z } from "zod";

export const createOrderSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            productId: z.string().trim().min(1),
            quantity: z.number().int().min(1).max(50),
          })
          .strict()
      )
      .min(1, "Cart cannot be empty")
      .max(30),
    shippingName: z.string().trim().min(2).max(100),
    shippingPhone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{9,20}$/, "Invalid phone number"),
    shippingAddress: z.string().trim().min(5).max(300),
    shippingCity: z.string().trim().min(2).max(80),
    deliveryZone: z.enum(["KANDY_FREE", "OTHER_AREAS", "STORE_PICKUP"]).default("OTHER_AREAS"),
    paymentMethod: z.enum(["COD", "CREDIT_CARD", "DEBIT_CARD", "KOKO"]).default("CREDIT_CARD"),
    promoCode: z.string().trim().toUpperCase().min(2).max(24).optional(),
    cardOfferId: z.string().trim().min(1).max(64).optional(),
  })
  .strict();

export const orderIdParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
  status: z
    .enum(["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
});

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(["PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
  })
  .strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;