// Auth & role-checking middlewares (requireAuth, requireRole).
// Reads the HttpOnly JWT cookie, attaches req.user, and blocks unauthorized/non-admin requests.

import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import type { Role } from "../generated/prisma/client.js";
import { AppError } from "../utils/appError.js";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
      };
    }
  }
}

export const AUTH_COOKIE_NAME = "synlon_access_token";

const jwtPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(["CUSTOMER", "ADMIN"]),
});

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token: unknown = req.cookies?.[AUTH_COOKIE_NAME];

  if (typeof token !== "string" || token.length === 0) {
    next(new AppError(401, "Authentication required", "UNAUTHORIZED"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const parsed = jwtPayloadSchema.safeParse(decoded);

    if (!parsed.success) {
      next(new AppError(401, "Invalid authentication token", "INVALID_TOKEN"));
      return;
    }

    req.user = {
      id: parsed.data.sub,
      role: parsed.data.role,
    };
    next();
  } catch {
    next(new AppError(401, "Invalid or expired authentication token", "INVALID_TOKEN"));
  }
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, "Authentication required", "UNAUTHORIZED"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, "Insufficient permissions", "FORBIDDEN"));
      return;
    }

    next();
  };
}