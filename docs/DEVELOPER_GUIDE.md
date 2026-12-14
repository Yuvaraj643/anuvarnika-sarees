# AnuVarnika Sarees — Full-Stack Developer Guide, Architecture, Testing & Troubleshooting

## 1. End-to-End Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│ FRONTEND (apps/web — Cloudflare Pages / Static Assets)                  │
│ React 18 • TypeScript • Tailwind CSS • Framer Motion • Zustand • Recharts│
│ • Navbar (Home, Sarees, OTP Sign-In, Admin-only Theme Studio)           │
│ • Storefront Views: Home, Sarees (Grid/List, Price Pills, New Arrivals) │
│ • Product Detail, Cart Drawer (Coupons), Checkout (UPI QR + UTR + R2)   │
│ • My Orders (Image/Name/Qty) & Live Delhivery Order Tracking + Reviews  │
│ • Full-Width Left-Sidebar Admin Hub (Analytics, UPI, Delhivery, Sarees, │
│   Dedicated Add/Edit Saree Page, Coupons, Store Settings & Reviews)     │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │ HTTPS /api/* (Signed HttpOnly Session Cookie)
┌──────────────────────────────▼──────────────────────────────────────────┐
│ BACKEND API (apps/api — Hono on Cloudflare Workers)                     │
│ • auth.routes.ts    (OTP generation, SHA-256 verify, rate limits, cookie│
│ • catalog.routes.ts (Products, price/new filters, PIN check, coupons)   │
│ • orders.routes.ts  (Atomic stock holds, UTR submit, Delhivery auto-sync│
│ • admin.routes.ts   (Approve/reject UPI, AWB sync, Saree/Variant CRUD,  │
│                      Coupons CRUD, Settings, Reviews, Analytics)        │
│ • theme.routes.ts   (Public theme read; anuvarnika.sarees@gmail.com PUT)│
│ • upload.routes.ts  (Cloudflare R2 upload & asset serving)              │
└──────────────────────────────┬──────────────────────────────────────────┘
                               │
         ┌─────────────────────┼─────────────────────┐
         ▼                     ▼                     ▼
┌─────────────────┐   ┌─────────────────┐   ┌───────────────────────────┐
│ Cloudflare D1   │   │ Cloudflare R2   │   │ External Integrations     │
│ (packages/db)   │   │ (BUCKET)        │   │ • Gmail REST API (OAuth2) │
│ 23 SQLite Tables│   │ Product Photos  │   │ • Telegram Bot API        │
│ Drizzle ORM     │   │ Payment Proofs  │   │ • Delhivery Tracking Link │
└─────────────────┘   └─────────────────┘   └───────────────────────────┘
```

### Monorepo Packages
- **`packages/shared`**: Shared TypeScript DTOs (`types.ts`), Zod validation schemas (`schemas.ts`), logo-extracted theme tokens & presets (`theme.ts`), integer paise formatting (`formatRupees`), NPCI UPI URI generator (`generateUpiUrl`), and Delhivery tracking URL builder (`generateDelhiveryTrackingUrl`).
- **`packages/db`**: Drizzle ORM schema (`schema.ts`, 23 tables), SQL schema migration (`migrations/0000_steady_mordo.sql`), UAT sample seed (`seeds/seed-uat.sql`), and clean Production seed (`seeds/seed-prod.sql`).
- **`apps/api`**: Hono serverless API running on Cloudflare Workers (`src/index.ts`) with services for deadlock-safe stock (`services/stock.ts`), Web Crypto OTP & sessions (`services/auth.ts`), Gmail REST API HTML emails (`lib/gmail-mailer.ts` & `services/email.ts`), Telegram Bot-Only owner alerts (`lib/telegram-owner-alert.ts`), atomic D1 visitor counter & traffic analytics (`routes/analytics.ts`), and direct Delhivery tracking URL routing (`routes/orders.routes.ts` & `routes/admin.routes.ts`).
- **`apps/web`**: React 18 storefront & Admin Hub with Zustand state (`useThemeStore`, `useAuthStore`, `useCartStore`, `useWishlistStore`), CSS custom-property live theme injection, Framer Motion page/card/drawer animations, and Recharts analytics.

---

## 2. Frontend Architecture Details
- **CSS Design Token Engine**: `useThemeStore.initTheme()` fetches `GET /api/theme` and writes `--bg-canvas`, `--surface-card`, `--brand-primary`, `--brand-accent`, `--brand-secondary`, `--ink-primary`, `--ink-muted`, `--font-heading`, and `--font-body` onto `:root`. Default typography is `Playfair Display` + `Inter`.
- **Admin-Only Header Customizer**: `Navbar.tsx` shows the Theme Studio icon (`Sliders`) **only** when `user.role === 'admin' && user.email === 'anuvarnika.sarees@gmail.com'`.
- **Storefront**:
  - `HomeView.tsx`: Hero banner + featured/new-arrival sections (automatically hidden when empty).
  - `ShopView.tsx`: Sarees page with **Grid / List Row** layout switcher, **Price Range** pills (`All`, `₹0–₹1,000`, `₹1,000–₹2,000`, `₹2,000–₹5,000`, `₹5,000–₹10,000`, `₹10,000+`), **New Arrivals Only** toggle, and Sort selector.
  - `MyOrdersView.tsx`: Displays each ordered item's thumbnail, title, shade, quantity, item total, order total, Delhivery AWB, direct **"Track on Delhivery ↗"** link (redirects to official Delhivery tracker), and **Order Details**.
- **Full-Width Left-Sidebar Admin Hub (`AdminDashboardView.tsx`)**:
  - **Analytics & Trends**: Revenue/order KPIs, 7-day revenue line chart, Most Viewed Sarees bar chart + clickable list (opens product detail), Top Ordered Sarees, and Low Stock alerts.
  - **UPI Approvals**: Instant 15s notification polling, UTR inspection, R2 payment screenshot preview, Approve / Reject with reason.
  - **Delhivery & Orders**: Enter Delhivery AWB number (or tracking link); the system automatically creates the customer tracking URL.
  - **Saree Catalog & Dedicated Add/Edit Saree Page**: Full-page editor (not a modal) with `(Optional)` badges on optional fields, R2 photo upload, multi-variant builder with **Add Variant** and **Delete Variant**, and Pin/Out-of-Stock/Archive controls.
  - **Coupons & Offers**: Create, toggle Active/Paused, and delete coupons.
  - **Settings & Reviews**: Live edit UPI ID, announcement bar text, shipping thresholds, and approve/hide customer reviews.

---

## 3. Backend & Database Architecture Details
- **Integer Paise**: All monetary values (`price_paise`, `mrp_paise`, `total_paise`, `discount_paise`) are stored as integers (`₹1 = 100 paise`).
- **Deadlock-Safe Stock Engine (`services/stock.ts`)**:
  - Order creation atomically executes `UPDATE product_variants SET reserved_stock = reserved_stock + ? WHERE id = ? AND is_active = 1 AND (stock_qty - reserved_stock) >= ?`.
  - Any contention returns HTTP `409 Conflict` and rolls back prior items in the batch.
  - Holds expire automatically after 15 minutes (`cleanupExpiredReservations`).
  - Every stock change is recorded in `inventory_transactions`.
- **Auth & Security (`services/auth.ts`, `middleware/auth.ts`)**:
  - 6-digit OTPs hashed with SHA-256 (`10m` expiry, max `5` wrong attempts, max `3` sends / `5m`).
  - Signed `HttpOnly`, `Secure` (hosted), `SameSite=None` (cross-origin UAT/Prod) or `SameSite=Lax` (local) session cookies.
  - `PUT /api/theme` strictly enforces `user.email === ADMIN_EMAIL` (`anuvarnika.sarees@gmail.com`).
- **Direct Delhivery Courier Tracking Link**:
  - When an admin dispatches an order with a Delhivery AWB number, the backend generates the direct tracking URL (`https://www.delhivery.com/track/package/${awbNumber}`) using `@anuvarnika/shared`.
  - In **My Orders** and **Order Details**, customers tap **Track on Delhivery** and are redirected straight to Delhivery's official tracking portal—zero API token complexity, zero maintenance cost, and 100% reliable tracking.

---

## 4. Environment Setup (Local, UAT, Production)

### A. Local Environment (No Cloudflare Account Required)
```bash
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars
pnpm db:migrate:local
pnpm db:seed:local            # Sample sarees for E2E testing
# OR: pnpm db:seed:local:clean  # Empty store baseline (matches Prod)
pnpm dev                     # API (http://127.0.0.1:8787) + Web (http://localhost:5173)
```

### B. UAT Environment (Verify End-to-End Before Going Live)
```bash
npx wrangler login
pnpm --filter @anuvarnika/api exec wrangler d1 create anuvarnika-db-uat
# Paste database_id into apps/api/wrangler.jsonc -> env.uat.d1_databases[0].database_id
pnpm --filter @anuvarnika/api exec wrangler r2 bucket create anuvarnika-assets-uat

cd apps/api
npx wrangler secret put SESSION_SECRET --env uat
npx wrangler secret put GMAIL_CLIENT_ID --env uat
npx wrangler secret put GMAIL_CLIENT_SECRET --env uat
npx wrangler secret put GMAIL_REFRESH_TOKEN --env uat
npx wrangler secret put TELEGRAM_BOT_TOKEN --env uat
npx wrangler secret put TELEGRAM_OWNER_CHAT_ID --env uat

cd ../..
pnpm db:migrate:uat
pnpm db:seed:uat
pnpm deploy:api:uat
cp apps/web/.env.uat.example apps/web/.env.uat   # Set VITE_API_URL to UAT Worker URL
pnpm deploy:web:uat
```

### C. Production Environment (Clean Live Store)
```bash
pnpm --filter @anuvarnika/api exec wrangler d1 create anuvarnika-db-prod
# Paste database_id into apps/api/wrangler.jsonc -> env.production.d1_databases[0].database_id
pnpm --filter @anuvarnika/api exec wrangler r2 bucket create anuvarnika-assets-prod

cd apps/api
npx wrangler secret put SESSION_SECRET --env production
npx wrangler secret put GMAIL_CLIENT_ID --env production
npx wrangler secret put GMAIL_CLIENT_SECRET --env production
npx wrangler secret put GMAIL_REFRESH_TOKEN --env production
npx wrangler secret put TELEGRAM_BOT_TOKEN --env production
npx wrangler secret put TELEGRAM_OWNER_CHAT_ID --env production

cd ../..
pnpm db:migrate:prod
pnpm db:seed:prod            # Clean DB: 0 demo products, admin anuvarnika.sarees@gmail.com ready
pnpm deploy:api:prod
cp apps/web/.env.production.example apps/web/.env.production  # Set VITE_API_URL & VITE_R2_PUBLIC_URL
pnpm deploy:web:prod
```

---

## 4b. Caching, CDN & Performance Architecture

- **Cloudflare R2 Public CDN (`R2_PUBLIC_URL` / `VITE_R2_PUBLIC_URL`)**:
  - Newly uploaded images return `https://pub-7e615863837c4d948506a2c292d9c80c.r2.dev/uploads/...` directly from R2's global edge CDN.
  - Legacy `/api/upload/...` DB paths are automatically resolved by `resolveAssetUrl()` in `apps/web/src/lib/api.ts` against `VITE_R2_PUBLIC_URL` (or `VITE_API_URL` fallback).
- **Backend Edge & Browser `Cache-Control` (`apps/api`)**:
  - `GET /api/categories`, `GET /api/filters`, `GET /api/hampers`, & `GET /api/theme`: `public, max-age=60..120, s-maxage=180..300, stale-while-revalidate=600`
  - `GET /api/products` & `GET /api/products/:slug`: `public, max-age=30, s-maxage=60, stale-while-revalidate=300`
  - `GET /api/upload/:key`: `public, max-age=31536000, immutable` with `Access-Control-Allow-Origin: *`
  - `GET /api/auth/me`: `no-store` (ensures fresh session validation on reload)
- **Frontend SWR Cache, Progressive Images & Bundle Splitting (`apps/web`)**:
  - `cachedFetchJson` in `apps/web/src/lib/api.ts` caches public catalog/category/filter/hamper/theme reads in memory + `sessionStorage` with TTLs (45s–120s), deduplicates concurrent identical `GET` requests, and automatically invalidates affected caches on admin updates.
  - `SmartImage` (`apps/web/src/components/SmartImage.tsx`) displays an ivory/gold shimmer + spinner loader while images load, applies `fetchPriority="high"` for hero/gallery images, and `index.html` preconnects to the R2 CDN.
  - `AdminDashboardView` (and `recharts`) is lazy-loaded via `React.lazy` in `Routes.tsx` so shoppers never download admin chart bundles.
  - `apps/web/vite.config.ts` splits `vendor-react`, `vendor-motion`, `vendor-charts`, and `vendor-icons` into independent immutable chunks.
  - `apps/web/public/_headers` configures `max-age=31536000, immutable` for `/assets/*` and `no-cache, no-store, must-revalidate` for `/index.html`.
- **Dual-Mode Session Auth (Cookie + Bearer Token)**:
  - `POST /api/auth/verify-otp` sets an `HttpOnly; Secure; SameSite=None` cookie **and** returns a signed `sessionToken` stored in `localStorage` and sent via `Authorization: Bearer <token>`. This guarantees persistent login across page reloads even on browsers that block cross-origin third-party cookies between `*.pages.dev` and `*.workers.dev`.

---

## 5. Testing Guide
- **Automated API E2E Suite (12/12 Tests)**:
  ```bash
  pnpm test
  ```
  Covers: Health & Theme tokens, Customer OTP flow & wrong-OTP rejection, Admin OTP login, Catalog filtering & coupon validation, Deadlock-safe 15-min stock hold, Over-reservation `409` blocking, Direct UPI UTR submission & duplicate UTR blocking, Admin payment approval & real stock deduction, Delhivery AWB tracking, Post-delivery review `403` gating before delivery & `200` after delivery, and Admin analytics.
- **Full Build Check**:
  ```bash
  pnpm build
  ```
- **Manual Local/UAT End-to-End Walkthrough**: Follow [`docs/LOCAL_AND_UAT_E2E_VERIFICATION_GUIDE.md`](./LOCAL_AND_UAT_E2E_VERIFICATION_GUIDE.md).

---

## 6. Troubleshooting Playbook

| Issue | Root Cause | Solution |
|---|---|---|
| `ERR_PNPM_IGNORED_BUILDS` on `pnpm install` | pnpm 11+ blocks postinstall scripts by default | Ensure `allowBuilds` is present in `pnpm-workspace.yaml` for `esbuild`, `sharp`, `workerd`, `better-sqlite3`. |
| Login succeeds in UAT/Prod, but reloads log the user out | Cross-origin cookies blocked when Pages (`*.pages.dev`) and Workers (`*.workers.dev`) are on different domains | Dual-mode auth sends both `HttpOnly` cookies and `Authorization: Bearer <token>` (`localStorage`); ensure both `apps/api` and `apps/web` are redeployed and `VITE_API_URL` uses `https://`. |
| `403 Forbidden` when saving Theme Studio | Logged-in user is not `anuvarnika.sarees@gmail.com` | Sign in with `anuvarnika.sarees@gmail.com` (or update `ADMIN_EMAIL` in `wrangler.jsonc`). |
| `429 Too Many Requests` on OTP | More than 3 OTP requests within 5 minutes for the same email | Wait 5 minutes or clear `otp_verifications` in local D1 during testing. |
| `409 Conflict` when placing order | Stock held by unexpired `awaiting_payment` orders (`reserved_stock`) | Wait 15 minutes for auto-expiry or reset local `reservation_expires_at` via SQL. |
| `409 Conflict` on UTR submission | Unique constraint on `payments.utr_reference` blocked duplicate UTR | Use a new unique 12-character UTR for each test order. |
| Customer clicks Track on Delhivery | Redirects to Delhivery portal | Customers track live parcel status directly on Delhivery; admin can also update order status to delivered in Admin Hub anytime. |
| R2 image returns 404 locally | Local Wrangler state cleared or `BUCKET` not bound | Re-upload image in Admin Hub while `pnpm dev` is running (stored in `.wrangler/state/v3/r2/`). |
