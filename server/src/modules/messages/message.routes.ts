// Contact Us form endpoint (rate-limited) plus admin inbox routes (read/unread, notes, delete).

import { Router, type NextFunction, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { requireAuth, requireRole } from "../../middlewares/auth.middleware.js";
import { AppError } from "../../utils/appError.js";

export const messageRouter = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many messages sent. Please wait a few minutes and try again." },
});

const createMessageSchema = z
  .object({
    name: z.string().trim().min(2, "Name is too short").max(100),
    email: z.string().trim().email("Invalid email address").max(120),
    phone: z
      .string()
      .trim()
      .max(25)
      .regex(/^[0-9+\-\s]*$/, "Invalid phone number")
      .optional(),
    subject: z.string().trim().max(120).optional(),
    message: z.string().trim().min(5, "Message is too short").max(2000),
  })
  .strict();

const updateMessageSchema = z
  .object({
    isRead: z.boolean().optional(),
    adminNote: z.string().trim().max(1000).nullable().optional(),
  })
  .strict();

const idParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

messageRouter.post("/", contactLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = createMessageSchema.parse(req.body);
    const saved = await prisma.contactMessage.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        phone: input.phone || null,
        subject: input.subject || null,
        message: input.message,
      },
      select: { id: true, createdAt: true },
    });
    res.status(201).json({ message: "Message sent successfully", id: saved.id });
  } catch (err) {
    next(err);
  }
});

messageRouter.get(
  "/admin/all",
  requireAuth,
  requireRole("ADMIN"),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const [messages, unreadCount] = await Promise.all([
        prisma.contactMessage.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
        prisma.contactMessage.count({ where: { isRead: false } }),
      ]);
      res.status(200).json({ messages, unreadCount });
    } catch (err) {
      next(err);
    }
  }
);

messageRouter.patch(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      const input = updateMessageSchema.parse(req.body);
      const existing = await prisma.contactMessage.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Message not found", "MESSAGE_NOT_FOUND");

      const updated = await prisma.contactMessage.update({
        where: { id },
        data: {
          ...(input.isRead !== undefined ? { isRead: input.isRead } : {}),
          ...(input.adminNote !== undefined ? { adminNote: input.adminNote } : {}),
        },
      });
      res.status(200).json({ message: updated });
    } catch (err) {
      next(err);
    }
  }
);

messageRouter.delete(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = idParamSchema.parse(req.params);
      const existing = await prisma.contactMessage.findUnique({ where: { id }, select: { id: true } });
      if (!existing) throw new AppError(404, "Message not found", "MESSAGE_NOT_FOUND");

      await prisma.contactMessage.delete({ where: { id } });
      res.status(200).json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);