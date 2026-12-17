// PayHere MD5 hash generation and webhook signature verification.
// Confirms payment amount/currency match the order before switching status to PAID.

import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../utils/appError.js";
import { cancelAndRestoreStock } from "../orders/order.service.js";

function md5Upper(value: string): string {
  return crypto.createHash("md5").update(value).digest("hex").toUpperCase();
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export function formatAmountLkr(totalCents: number): string {
  return (totalCents / 100).toFixed(2);
}

export async function buildPayHereCheckoutPayload(
  orderId: string,
  userId: string,
  serverOrigin: string
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      userId: true,
      status: true,
      totalCents: true,
      shippingName: true,
      shippingPhone: true,
      shippingAddress: true,
      shippingCity: true,
      user: { select: { email: true } },
      items: { select: { quantity: true, product: { select: { name: true } } } },
    },
  });

  if (!order) {
    throw new AppError(404, "Order not found", "ORDER_NOT_FOUND");
  }
  if (order.userId !== userId) {
    throw new AppError(403, "You cannot pay for another user's order", "FORBIDDEN");
  }
  if (order.status !== "PENDING") {
    throw new AppError(400, "Order is already " + order.status, "ORDER_NOT_PAYABLE");
  }

  const amount = formatAmountLkr(order.totalCents);
  const currency = "LKR";
  const secretHash = md5Upper(env.PAYHERE_MERCHANT_SECRET);
  const hash = md5Upper(
    env.PAYHERE_MERCHANT_ID + order.orderNumber + amount + currency + secretHash
  );

  const [firstName, ...rest] = order.shippingName.split(/\s+/);
  const lastName = rest.join(" ") || "Customer";
  const itemsSummary = order.items
    .map((i) => i.product.name + " x" + i.quantity)
    .join(", ")
    .slice(0, 120);

  const clientBase = stripTrailingSlash(env.CLIENT_URL);
  const apiOrigin = stripTrailingSlash(serverOrigin);

  return {
    checkoutUrl:
      env.PAYHERE_SANDBOX === "true"
        ? "https://sandbox.payhere.lk/pay/checkout"
        : "https://www.payhere.lk/pay/checkout",
    sandbox: env.PAYHERE_SANDBOX === "true",
    payload: {
      merchant_id: env.PAYHERE_MERCHANT_ID,
      return_url: clientBase + "/orders/" + order.id + "?payment=success",
      cancel_url: clientBase + "/orders/" + order.id + "?payment=cancelled",
      notify_url: apiOrigin + "/api/payments/payhere/notify",
      order_id: order.orderNumber,
      items: itemsSummary,
      currency,
      amount,
      first_name: firstName ?? "Customer",
      last_name: lastName,
      email: order.user.email,
      phone: order.shippingPhone,
      address: order.shippingAddress,
      city: order.shippingCity,
      country: "Sri Lanka",
      hash,
    },
  };
}

export interface PayHereWebhookPayload {
  merchant_id: string;
  order_id: string;
  payment_id: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
  md5sig: string;
}

export async function processPayHereWebhook(payload: PayHereWebhookPayload) {
  if (payload.merchant_id !== env.PAYHERE_MERCHANT_ID) {
    throw new AppError(403, "Invalid merchant_id", "INVALID_MERCHANT");
  }

  const secretHash = md5Upper(env.PAYHERE_MERCHANT_SECRET);
  const expectedSig = md5Upper(
    payload.merchant_id +
      payload.order_id +
      payload.payhere_amount +
      payload.payhere_currency +
      payload.status_code +
      secretHash
  );

  if (!safeEqual(expectedSig, payload.md5sig.toUpperCase())) {
    throw new AppError(403, "Invalid PayHere webhook signature", "INVALID_SIGNATURE");
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: payload.order_id },
    select: { id: true, status: true, totalCents: true },
  });

  if (!order) {
    throw new AppError(404, "Order not found", "ORDER_NOT_FOUND");
  }

  // Status "2" = Payment Success
  if (payload.status_code === "2") {
    const expectedAmount = formatAmountLkr(order.totalCents);
    const receivedAmount = Number(payload.payhere_amount.replace(/,/g, "")).toFixed(2);
    if (receivedAmount !== expectedAmount || payload.payhere_currency !== "LKR") {
      throw new AppError(400, "Payment amount/currency mismatch", "AMOUNT_MISMATCH");
    }

    // Idempotent transition: only PENDING -> PAID
    await prisma.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: {
        status: "PAID",
        paymentRef: payload.payment_id,
      },
    });

    return { orderId: order.id, status: "PAID" };
  }

  // Status "-1" (Canceled) or "-2" (Failed) -> Cancel & restore stock once
  if (payload.status_code === "-1" || payload.status_code === "-2") {
    await cancelAndRestoreStock(order.id);
    return { orderId: order.id, status: "CANCELLED" };
  }

  return { orderId: order.id, status: order.status };
}

export async function simulateSandboxPayment(orderId: string, userId: string) {
  if (env.PAYHERE_SANDBOX !== "true") {
    throw new AppError(403, "Sandbox simulation is disabled in production mode", "FORBIDDEN");
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNumber: true, userId: true, status: true, totalCents: true },
  });

  if (!order) throw new AppError(404, "Order not found", "ORDER_NOT_FOUND");
  if (order.userId !== userId) throw new AppError(403, "Forbidden", "FORBIDDEN");
  if (order.status !== "PENDING") {
    throw new AppError(400, "Order is already " + order.status, "ORDER_NOT_PAYABLE");
  }

  const amount = formatAmountLkr(order.totalCents);
  const paymentId = "SANDBOX-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  const secretHash = md5Upper(env.PAYHERE_MERCHANT_SECRET);
  const md5sig = md5Upper(
    env.PAYHERE_MERCHANT_ID + order.orderNumber + amount + "LKR2" + secretHash
  );

  // Exercises the exact same cryptographic webhook verification path
  return processPayHereWebhook({
    merchant_id: env.PAYHERE_MERCHANT_ID,
    order_id: order.orderNumber,
    payment_id: paymentId,
    payhere_amount: amount,
    payhere_currency: "LKR",
    status_code: "2",
    md5sig,
  });
}