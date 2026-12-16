import type { CookieOptions, NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import { AUTH_COOKIE_NAME } from "../../middlewares/auth.middleware.js";
import { AppError } from "../../utils/appError.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import {
    ACCESS_TOKEN_MAX_AGE_SEC,
    getUserProfile,
    loginUser,
    registerUser,
} from "./auth.service.js";

function getAuthCookieOptions(): CookieOptions {
    const isProd = env.NODE_ENV === "production";
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax",
        maxAge: ACCESS_TOKEN_MAX_AGE_SEC * 1000,
        path: "/",
    };
}

export async function handleRegister(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const input = registerSchema.parse(req.body);
        const { user, token } = await registerUser(input);

        res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
        res.status(201).json({ user });
    } catch (err) {
        next(err);
    }
}

export async function handleLogin(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const input = loginSchema.parse(req.body);
        const { user, token } = await loginUser(input);

        res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
        res.status(200).json({ user });
    } catch (err) {
        next(err);
    }
}

export function handleLogout(_req: Request, res: Response): void {
    const isProd = env.NODE_ENV === "production";
    res.clearCookie(AUTH_COOKIE_NAME, {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax",
        path: "/",
    });
    res.status(200).json({ message: "Logged out successfully" });
}

export async function handleMe(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        if (!req.user) {
            throw new AppError(401, "Authentication required", "UNAUTHORIZED");
        }
        const user = await getUserProfile(req.user.id);
        res.status(200).json({ user });
    } catch (err) {
        next(err);
    }
}