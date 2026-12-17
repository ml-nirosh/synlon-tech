// Loads and validates .env variables using Zod on startup.
// If a required key (like DATABASE_URL or JWT_SECRET) is missing, the server fails fast here.

import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_URL: z.string().url(),
  SERVER_URL: z.string().url().optional(),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  PAYHERE_MERCHANT_ID: z.string().min(1).default("1211149"),
  PAYHERE_MERCHANT_SECRET: z.string().min(8).default("synlon_dev_payhere_sandbox_secret"),
  PAYHERE_SANDBOX: z.enum(["true", "false"]).default("true"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;