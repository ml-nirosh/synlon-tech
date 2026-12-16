// Main Express application setup.
// Configures Helmet security headers, CORS with credentials, rate limiting,
// mounts all /api/* routes, and formats Zod / Prisma / AppError responses.
// Tip: Whenever you add a new backend module, remember to register its router here.

import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { cardOfferRouter } from "./modules/card-offers/cardOffer.routes.js";
import { categoryRouter } from "./modules/categories/category.routes.js";
import { messageRouter } from "./modules/messages/message.routes.js";
import { orderRouter } from "./modules/orders/order.routes.js";
import { paymentRouter } from "./modules/payments/payment.routes.js";
import { productRouter } from "./modules/products/product.routes.js";
import { promotionRouter } from "./modules/promotions/promotion.routes.js";
import { reviewRouter } from "./modules/reviews/review.routes.js";
import { settingsRouter } from "./modules/settings/settings.routes.js";
import { AppError } from "./utils/appError.js";

export const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  })
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "50kb" }));
app.use(cookieParser());

app.get("/api/health", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      status: "ok",
      service: "synlon-tech-api",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

app.use("/api/auth", authRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/products", productRouter);
app.use("/api/orders", orderRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/promotions", promotionRouter);
app.use("/api/card-offers", cardOfferRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/messages", messageRouter);
app.use("/api/reviews", reviewRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found" });
});

function isPrismaUniqueError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (isPrismaUniqueError(err)) {
    res.status(409).json({
      error: "A record with this unique value already exists",
      code: "CONFLICT",
    });
    return;
  }

  console.error("[Unhandled Error]", err);
  res.status(500).json({
    error: env.NODE_ENV === "production" ? "Internal server error" : "Unexpected server error",
  });
});