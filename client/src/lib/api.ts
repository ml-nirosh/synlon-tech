// Central fetch wrapper for talking to the Express API.
// Automatically sends credentials ('include') so HttpOnly auth cookies work on every request.
// Update NEXT_PUBLIC_API_URL in .env.local if the backend port or domain changes.

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    credentials: "include",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    const message =
      typeof data.error === "string" ? data.error : `Request failed (${res.status})`;
    const code = typeof data.code === "string" ? data.code : undefined;
    throw new ApiError(res.status, message, code);
  }

  return data as T;
}

export function formatLkr(priceCents: number): string {
  const amount = priceCents / 100;
  return `Rs ${amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatInstallment(priceCents: number, months = 3): string {
  const perMonth = priceCents / 100 / months;
  return `Rs ${perMonth.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}