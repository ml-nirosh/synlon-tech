# SynlonTek - Tech & Electronics E-Commerce Store

SynlonTek is a full-stack online store built for selling tech gadgets and electronic accessories in Sri Lanka. It features an Apple VisionOS-inspired dark glass interface that works smoothly across desktop, tablet, and mobile devices.

Instead of hardcoded demo logins, this store starts clean. You create your own administrator account from the terminal and manage products, categories, promo codes, bank card offers, delivery fees, customer inquiries, product reviews, and store settings directly from the Admin Console.

> **Live Storefront:** `[Add your Vercel URL here]`
> **Backend Health Check:** `[Add your Render URL here]/api/health`

---

## Screenshots

*(Add screenshots of your Home page, Shop filters, Checkout page, and Admin Console inside a `screenshots/` folder and uncomment below before publishing.)*

<!--
![Home Page](./screenshots/home.png)
![Checkout Page](./screenshots/checkout.png)
![Admin Console](./screenshots/admin.png)
-->

---

## Key Features

### Customer Experience
* **Smart Browsing & Filtering:** Search by product name, description, or SKU; filter by category, in-stock status, active deals, and LKR price range; and sort by newest or price.
* **Live Currency Switcher (LKR / USD):** Switch between Sri Lankan Rupees (`Rs`) and US Dollars (`$`) from the top navigation bar using the exchange rate set by the store admin.
* **Slide-Over Cart Drawer:** Add items and adjust quantities from any page without losing your place.
* **Flexible Delivery Options:**
  * Kandy & surrounding areas (default **Free**, areas and fee editable by admin)
  * Other areas islandwide courier (default **Rs 400**, editable by admin)
  * Free in-store pickup
* **Multiple Payment Methods:** Cash on Delivery (COD), Credit Card, Debit Card, and Koko Pay (3x instalments), with live service charge and instalment breakdowns.
* **Promo Codes & Bank Card Offers:** One-click copy for active voucher codes on the home banner, promo validation at checkout, and selectable Credit/Debit card bank offers.
* **Reviews, Order Tracking & Support:** Rate and review products, view official store replies, track order statuses, and send inquiries through the Contact page.

### Admin Console (`/admin`)
* **Full Product Management:** Add, edit, quick-restock (`+5` / `-1`), archive/restore, or permanently delete products (permanent delete is safely blocked if the item appears in existing customer orders). Supports optional original prices for automatic `Save %` sale badges and multi-image gallery URLs.
* **Category Management:** Create, rename, and safely delete categories.
* **Promotions & Bank Card Offers:** Launch percentage or fixed LKR voucher codes with minimum order amounts, max caps, usage limits, and expiry dates. Create Credit/Debit card bank offers and toggle home banner visibility.
* **Order Management:** Monitor live KPIs, view delivery zones and payment methods, and update order statuses (`PENDING` -> `PAID` -> `PROCESSING` -> `SHIPPED` -> `DELIVERED` or `CANCELLED`). Cancelling a pending order automatically restores reserved stock and promo usage.
* **Inbox & Review Replies:** Read Contact Us messages, toggle read/unread status, save internal staff notes, and publish official replies under customer product reviews.
* **Live Store & Fee Settings:** Update shop name, logo URL, address, phone, email, WhatsApp number, business hours, USD exchange rate, delivery fees, and COD/Card/Koko surcharges without touching code.
* **Maintenance Mode:** Pause public shopping with a custom notice while keeping full access for signed-in admins.

---

## Tech Stack

* **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zustand, Lucide Icons
* **Backend:** Node.js, Express, TypeScript, Zod, Helmet, Express Rate Limit
* **Database:** PostgreSQL (Neon Cloud) with Prisma ORM
* **Auth & Payments:** HttpOnly JWT cookies, bcrypt password hashing, PayHere sandbox checkout and webhook verification

---

## Project Structure

```text
synlon-tech/
|-- client/                  # Next.js frontend
|   |-- src/app/             # Pages (home, shop, categories, products, cart, orders, contact, login, admin)
|   |-- src/components/      # Navbar, MobileDock, CartDrawer, ProductCard, PromoBannerStrip, MaintenanceGate, Footer
|   |-- src/store/           # Zustand stores (auth, cart, settings & currency)
|   +-- src/lib/             # API client & formatters
|
+-- server/                  # Express + Prisma backend
    |-- prisma/              # Schema, migrations, category seed, and admin CLI scripts
    +-- src/modules/         # auth, categories, products, orders, payments, promotions, card-offers, settings, messages, reviews
```

---

## Running Locally

### Requirements
* Node.js 20+
* A PostgreSQL database (the free tier on [Neon](https://neon.tech) works well)

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/synlon-tech.git
cd synlon-tech
```

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your database and secret values:
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000
DATABASE_URL="postgresql://user:password@host/neondb?sslmode=require"
JWT_SECRET="use-a-long-random-secret-here"
PAYHERE_MERCHANT_ID="1211149"
PAYHERE_MERCHANT_SECRET="your-payhere-sandbox-secret"
PAYHERE_SANDBOX="true"
```

Run migrations and seed the default categories:
```bash
npx prisma migrate dev
npm run db:seed
```

### 3. Create Your Admin Account
Create an administrator account from the `server` directory:
```bash
npx tsx prisma/set-admin.ts "admin@yourdomain.com" "Your Name" "YourStrongPassword123"
```

Start the backend API (`http://localhost:5000`):
```bash
npm run dev
```

### 4. Frontend Setup
In a second terminal:
```bash
cd client
npm install
cp .env.example .env.local
```

Verify `client/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Start the frontend (`http://localhost:3000`):
```bash
npm run dev
```

Visit `http://localhost:3000`, sign in with your admin account, and open `/admin` to add products and customize your store.

---

## Security & Checkout Design

* **Server-Side Pricing:** The client only sends product IDs, quantities, delivery zone, payment method, and optional offer IDs. All totals, discounts, delivery fees, and payment surcharges are calculated on the server from PostgreSQL records.
* **Atomic Stock & Promo Limits:** Order creation runs inside `prisma.$transaction`, ensuring stock and voucher usage limits cannot be oversold under concurrent requests.
* **Hardened Auth & Validation:** Passwords are hashed with `bcrypt`, sessions use `HttpOnly` JWT cookies, admin routes enforce server-side role checks, all payloads are validated with Zod, and public forms are rate-limited.

---

## Main API Routes

| Area | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| **Catalog** | `GET/POST/PATCH/DELETE /api/categories`, `GET /api/products`, `GET /api/products/:slug`, `POST/PATCH/DELETE /api/products` |
| **Orders** | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/:id`, `GET /api/orders/admin/stats`, `GET /api/orders/admin/all`, `PATCH /api/orders/:id/status` |
| **Payments** | `POST /api/payments/payhere/checkout`, `POST /api/payments/payhere/notify`, `POST /api/payments/payhere/sandbox-simulate` |
| **Offers** | `GET /api/promotions/active`, `POST /api/promotions/validate`, `GET /api/card-offers/active` *(plus admin CRUD routes)* |
| **Store & Support** | `GET/PATCH /api/settings`, `POST /api/messages`, `GET /api/reviews/product/:productId`, `POST /api/reviews`, `PATCH /api/reviews/:id/reply` |

---

## Deployment Notes

* **Backend (Render):** Set Root Directory to `server`, Build Command to `npm install && npm run build`, Start Command to `npm run start`, and configure your environment variables (`NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `PAYHERE_SANDBOX=true`).
* **Frontend (Vercel):** Set Root Directory to `client` and set `NEXT_PUBLIC_API_URL` to your deployed Render API URL ending with `/api`.
* Update `CLIENT_URL` on Render to your final Vercel URL (without a trailing slash) so CORS and cookies work properly.

---

## License

MIT License