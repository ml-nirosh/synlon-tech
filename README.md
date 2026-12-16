# Synlon Tech — Full-Stack Electronic Accessories E-Commerce Platform

A production-grade full-stack e-commerce application for electronic accessories (ANC earbuds, GaN fast chargers, Bluetooth speakers, and power banks), engineered with strict TypeScript across frontend and backend, ACID PostgreSQL stock reservation, HttpOnly JWT authentication, and PayHere sandbox webhook verification.

> **Live Demo:** `[Add Vercel URL after deployment]`  
> **API Health:** `[Add Render URL]/api/health`

### Recruiter Demo Accounts (One-Click Login Available on `/login`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `demo@synlontech.lk` | `Customer@1234` |
| **Admin** | `admin@synlontech.lk` | `Admin@1234` |

---

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Zustand, Lucide Icons
- **Backend:** Node.js, Express, TypeScript (strict), Zod validation, Helmet, Express Rate Limit
- **Database:** PostgreSQL (Neon Cloud) + Prisma ORM v7 (`@prisma/adapter-pg`)
- **Payments:** PayHere Checkout Hash Generation & Cryptographically Verified Webhook (`MD5` + `crypto.timingSafeEqual`)

---

## Architecture & Engineering Highlights
- **Zero-Trust Server-Side Pricing:** Checkout payloads accept only `{ productId, quantity }`; totals are calculated exclusively from authoritative database records in integer minor units (`priceCents`) to eliminate floating-point rounding bugs.
- **Atomic Inventory Reservation:** Orders run inside `prisma.$transaction` with conditional `stock >= quantity` updates to prevent overselling under concurrent requests. Cancelled/failed pending orders atomically restore stock.
- **Price Snapshotting:** `order_items.unit_price_cents_snap` preserves historical invoice totals even if product prices change later.
- **Hardened Auth & RBAC:** `bcryptjs` (cost 12) password hashing, JWT stored in `HttpOnly` + `SameSite` cookies, strict server-side role enforcement (`CUSTOMER` vs `ADMIN`), and resource-ownership checks to prevent IDOR.
- **Webhook-Driven Payment Confirmation:** Order transitions (`PENDING -> PAID`) are idempotent and verified via PayHere `md5sig` signature and LKR amount/currency checks.

---

## Core API Endpoints
- `POST /api/auth/register` | `POST /api/auth/login` | `POST /api/auth/logout` | `GET /api/auth/me`
- `GET /api/categories`
- `GET /api/products` (pagination, debounced search, category/stock filters, sorting) | `GET /api/products/:slug`
- `POST /api/products` | `PATCH /api/products/:id` | `DELETE /api/products/:id` *(Admin RBAC — Soft Delete)*
- `POST /api/orders` | `GET /api/orders/my` | `GET /api/orders/:id`
- `GET /api/orders/admin/stats` | `GET /api/orders/admin/all` | `PATCH /api/orders/:id/status` *(Admin RBAC)*
- `POST /api/payments/payhere/checkout` | `POST /api/payments/payhere/notify` | `POST /api/payments/payhere/sandbox-simulate`

---

## Local Setup
```bash
# 1. Backend
cd server
cp .env.example .env   # Fill DATABASE_URL & JWT_SECRET
npm install
npx prisma migrate dev
npm run db:seed
npm run dev            # http://localhost:5000

# 2. Frontend (new terminal)
cd client
cp .env.example .env.local
npm install
npm run dev            # http://localhost:3000
