// Auth endpoints: register, login, logout, and /me session check.
// Login/register are rate-limited to protect against brute-force attempts.

import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { handleLogin, handleLogout, handleMe, handleRegister } from "./auth.controller.js";

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Please try again later." },
});

authRouter.post("/register", authLimiter, handleRegister);
authRouter.post("/login", authLimiter, handleLogin);
authRouter.post("/logout", handleLogout);
authRouter.get("/me", requireAuth, handleMe);