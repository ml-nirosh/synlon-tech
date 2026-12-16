// Live store settings endpoint (singleton row id = 'default').
// Controls shop name/logo, address, hours, maintenance mode, USD rate, delivery fees, and payment fees.

import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";

export const settingsRouter = Router();

function isValidHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const httpsUrlOrEmpty = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === "" || isValidHttpsUrl(v),
    "Shop icon URL must be a valid HTTPS URL"
  );

const updateSettingsSchema = z
  .object({
    storeName: z.string().trim().min(2).max(60).optional(),
    logoUrl: httpsUrlOrEmpty.nullable().optional(),
    address: z.string().trim().min(5).max(300).optional(),
    phone: z.string().trim().min(7).max(60).optional(),
    email: z.string().trim().email().max(120).optional(),
    whatsappNumber: z
      .string()
      .trim()
      .max(25)
      .regex(/^[0-9+\-\s]*$/, "Invalid WhatsApp number")
      .nullable()
      .optional(),
    openingHours: z.string().trim().min(5).max(200).optional(),
    maintenanceMode: z.boolean().optional(),
    maintenanceMessage: z.string().trim().min(5).max(400).optional(),
    usdExchangeRate: z.number().min(50).max(2000).optional(),
    kandyDeliveryFeeCents: z.number().int().min(0).max(5_000_000).optional(),
    otherAreaDeliveryFeeCents: z.number().int().min(0).max(5_000_000).optional(),
    freeDeliveryAreas: z.string().trim().min(2).max(300).optional(),
    codFeeCents: z.number().int().min(0).max(5_000_000).optional(),
    creditCardFeePercent: z.number().min(0).max(30).optional(),
    debitCardFeePercent: z.number().min(0).max(30).optional(),
    kokoFeePercent: z.number().min(0).max(30).optional(),
  })
  .strict();

export async function getOrCreateSettings() {
  return prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
}

settingsRouter.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await getOrCreateSettings();
    res.status(200).json({ settings });
  } catch (err) {
    next(err);
  }
});

settingsRouter.patch(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = updateSettingsSchema.parse(req.body);
      await getOrCreateSettings();

      const cleanedLogo =
        input.logoUrl === undefined ? undefined : input.logoUrl === "" ? null : input.logoUrl;
      const cleanedWhatsapp =
        input.whatsappNumber === undefined
          ? undefined
          : input.whatsappNumber === ""
            ? null
            : input.whatsappNumber;

      const settings = await prisma.storeSetting.update({
        where: { id: "default" },
        data: {
          ...(input.storeName !== undefined ? { storeName: input.storeName } : {}),
          ...(cleanedLogo !== undefined ? { logoUrl: cleanedLogo } : {}),
          ...(input.address !== undefined ? { address: input.address } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(cleanedWhatsapp !== undefined ? { whatsappNumber: cleanedWhatsapp } : {}),
          ...(input.openingHours !== undefined ? { openingHours: input.openingHours } : {}),
          ...(input.maintenanceMode !== undefined ? { maintenanceMode: input.maintenanceMode } : {}),
          ...(input.maintenanceMessage !== undefined
            ? { maintenanceMessage: input.maintenanceMessage }
            : {}),
          ...(input.usdExchangeRate !== undefined ? { usdExchangeRate: input.usdExchangeRate } : {}),
          ...(input.kandyDeliveryFeeCents !== undefined
            ? { kandyDeliveryFeeCents: input.kandyDeliveryFeeCents }
            : {}),
          ...(input.otherAreaDeliveryFeeCents !== undefined
            ? { otherAreaDeliveryFeeCents: input.otherAreaDeliveryFeeCents }
            : {}),
          ...(input.freeDeliveryAreas !== undefined
            ? { freeDeliveryAreas: input.freeDeliveryAreas }
            : {}),
          ...(input.codFeeCents !== undefined ? { codFeeCents: input.codFeeCents } : {}),
          ...(input.creditCardFeePercent !== undefined
            ? { creditCardFeePercent: input.creditCardFeePercent }
            : {}),
          ...(input.debitCardFeePercent !== undefined
            ? { debitCardFeePercent: input.debitCardFeePercent }
            : {}),
          ...(input.kokoFeePercent !== undefined ? { kokoFeePercent: input.kokoFeePercent } : {}),
        },
      });

      res.status(200).json({ settings });
    } catch (err) {
      next(err);
    }
  }
);