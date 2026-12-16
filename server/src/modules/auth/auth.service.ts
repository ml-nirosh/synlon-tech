// Handles password hashing (bcrypt), user creation, credential checks, and JWT signing.
// Note: Public registration always assigns role CUSTOMER; admins are created via CLI.

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";
import type { Role } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/appError.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

const BCRYPT_ROUNDS = 12;
export const ACCESS_TOKEN_MAX_AGE_SEC = 7 * 24 * 60 * 60; // 7 days

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    role: true,
    createdAt: true,
} as const;

function signAccessToken(userId: string, role: Role): string {
    return jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
        expiresIn: ACCESS_TOKEN_MAX_AGE_SEC,
    });
}

export async function registerUser(input: RegisterInput) {
    const existing = await prisma.user.findUnique({
        where: { email: input.email },
        select: { id: true },
    });

    if (existing) {
        throw new AppError(409, "An account with this email already exists", "EMAIL_EXISTS");
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    const user = await prisma.user.create({
        data: {
            name: input.name,
            email: input.email,
            passwordHash,
            role: "CUSTOMER", // Always enforce least privilege on public registration
        },
        select: publicUserSelect,
    });

    const token = signAccessToken(user.id, user.role);
    return { user, token };
}

export async function loginUser(input: LoginInput) {
    const userRecord = await prisma.user.findUnique({
        where: { email: input.email },
        select: {
            ...publicUserSelect,
            passwordHash: true,
        },
    });

    if (!userRecord) {
        throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    const passwordValid = await bcrypt.compare(input.password, userRecord.passwordHash);
    if (!passwordValid) {
        throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }

    const { passwordHash: _removed, ...user } = userRecord;
    const token = signAccessToken(user.id, user.role);
    return { user, token };
}

export async function getUserProfile(userId: string) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: publicUserSelect,
    });

    if (!user) {
        throw new AppError(404, "User not found", "USER_NOT_FOUND");
    }

    return user;
}