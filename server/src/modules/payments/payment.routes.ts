// PayHere payment endpoints: signed checkout payload, webhook notify handler, and sandbox test trigger.

import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { AppError } from "../../utils/appError.js";
import {
  buildPayHereCheckoutPayload,
  processPayHereWebhook,
  simulateSandboxPayment,
} from "./payment.service.js";

export const paymentRouter = Router();

const orderIdBodySchema = z.object({ orderId: z.string().trim().min(1) }).strict();

const payHereWebhookSchema = z.object({
  merchant_id: z.string().min(1),
  order_id: z.string().min(1),
  payment_id: z.string().min(1),
  payhere_amount: z.string().min(1),
  payhere_currency: z.string().min(1),
  status_code: z.string().min(1),
  md5sig: z.string().min(1),
});

function resolveServerOrigin(req: Request): string {
  if (env.SERVER_URL) return env.SERVER_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  }
  if (process.env.RENDER_EXTERNAL_URL) return process.env.RENDER_EXTERNAL_URL;
  const forwardedProto = req.headers["x-forwarded-proto"];
  const proto =
    typeof forwardedProto === "string"
      ? (forwardedProto.split(",")[0]?.trim() || req.protocol)
      : req.protocol;
  const host = req.get("host");
  return host ? proto + "://" + host : "http://localhost:" + env.PORT;
}

// Generate signed PayHere checkout payload
paymentRouter.post(
  "/payhere/checkout",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
      const { orderId } = orderIdBodySchema.parse(req.body);
      const serverOrigin = resolveServerOrigin(req);
      const checkout = await buildPayHereCheckoutPayload(orderId, req.user.id, serverOrigin);
      res.status(200).json(checkout);
    } catch (err) {
      next(err);
    }
  }
);

// Official PayHere server-to-server webhook (form-urlencoded or JSON)
paymentRouter.post(
  "/payhere/notify",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = payHereWebhookSchema.parse(req.body);
      const result = await processPayHereWebhook(payload);
      res.status(200).json({ received: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);

// One-click Sandbox Payment Simulator (for recruiter demo & local testing)
paymentRouter.post(
  "/payhere/sandbox-simulate",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new AppError(401, "Authentication required", "UNAUTHORIZED");
      const { orderId } = orderIdBodySchema.parse(req.body);
      const result = await simulateSandboxPayment(orderId, req.user.id);
      res.status(200).json({ simulated: true, ...result });
    } catch (err) {
      next(err);
    }
  }
);