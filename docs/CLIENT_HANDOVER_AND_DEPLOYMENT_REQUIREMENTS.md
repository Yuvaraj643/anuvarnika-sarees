# AnuVarnika Sarees — Project Overview, End-to-End Flow & Client Deployment Requirements

**Prepared for:** AnuVarnika Sarees (`anuvarnika.sarees@gmail.com`)  
**Platform:** Cloudflare Serverless Stack (Zero Monthly Infrastructure Cost)

---

## 1. What We Implemented (Complete Feature Summary)

### A. Customer Storefront (`apps/web`)
- **Brand Identity & Live Theme Engine:** Extracted from `logo.jpeg` with caption `Twrill in Tradition🪷` (Warm Ivory `#FAF5EB`, Deep Crimson `#7A231E`, Heritage Gold `#A8793E`, `Playfair Display` + `Inter` typography), progressive shimmer image loaders, and smooth multi-page routes (`/`, `/sarees`, `/saree/:slug`, `/hampers`, `/hampers/:id`, `/hampers/customize`, `/wishlist`, `/checkout`, `/orders`).
- **Sarees Page & Dynamic Multi-Select Filters:** Instant **Grid / List Row** layout switcher, dynamic **Multi-Select CMS Filters**, **Price Range** pills, **New Arrivals Only** filter, and sorting. Unpaid checkout holds display **"On Hold"** rather than "Sold Out".
- **Gift Hampers Collection (`/hampers`, `/hampers/classic`, `/hampers/royal`, `/hampers/customize`):** Three gifting tiers (**Classic** `₹2,000+`, **Royal** `₹2,999+`, **Customized** `Price on request`), occasion filters (`Birthday`, `Wedding`, `Anniversary`, `Festival`, `Just Because`), 4-photo hamper galleries, bangle sizes (`2.2`–`2.8`), gift messages, and a 5-step **Build Your Own Hamper** quote wizard.
- **Product Detail Page:** High-resolution gallery, color variant swatches with per-variant pricing/stock, live **Delivery PIN Code Check**, wishlist toggle, and verified post-delivery reviews.
- **Cart & Promo Coupons:** Slide-over bag drawer supporting both sarees and gift hampers, live free-shipping progress bar, and coupon validation (`FESTIVE10`, `WELCOME500`, etc.).
- **Email Verification (OTP) Gate & Persistent Auth:** Dual cookie + Bearer token session auth so logins persist cleanly across reloads on all browsers.
- **Direct UPI QR Checkout (0% Gateway Fee):** Dynamic NPCI UPI QR code for `chitralaanusha@ybl`, 12-digit UTR bank reference submission, optional payment screenshot upload, tax/dispatch/return transparency, and duplicate-UTR protection.
- **My Orders & Direct Delhivery Tracking:** Shows each ordered item's image, title, shade/bangle size, quantity, item price, order total, Delhivery AWB, and a 1-tap **"Track on Delhivery ↗"** link.
- **Verified Post-Delivery Reviews:** Strictly unlocked only after an order reaches `delivered`.

### B. Admin Command Hub (`anuvarnika.sarees@gmail.com` Only)
- **Full-Width Left-Sidebar Dashboard (Responsive 2-Column Mobile Grid):**
  1. **Analytics & Net Profit Trends:** Verified revenue, **Sales & Net Profit Breakdown** (Gross Revenue − Saree Cost − Delivery Cost − Other Charges = Net Profit & Margin %), **Per-Saree Net Profit Table**, order counts, 7-day revenue chart, **Most Viewed / Top Ordered Sarees**, and **Low Stock Alerts**.
  2. **Pending UPI Approvals:** Instant Telegram Bot deep-link + header badge alert on UTR submission, uploaded proof viewer, **Approve & Confirm** (deducts real stock) or **Reject with Reason** (releases hold).
  3. **Delhivery & Orders:** Filter orders by payment/delivery status (`All`, `Payment Pending`, `Paid`, `Shipped`, `Delivered`, `Failed`), search by Order #/Name/UTR, and enter Delhivery AWB ID.
  4. **Saree Catalog & Dedicated Add/Edit Saree Page:** Photo upload at top, multi-select filter tagging with inline `+ Add`, **Unit Cost & Net Profit Calculator**, multi-variant builder, Pin-to-Top, Sold-Out, and Archive controls.
  5. **Gift Hampers & Custom Requests:** Manage Classic & Royal Gift Hampers (contents, occasions, variants, stock, packaging, dispatch time) and review/quote incoming Custom Hamper Requests (`CHR-...`).
  6. **Filters CMS & Users/Orders:** Manage dynamic storefront filter types/values, and inspect all registered users and their order histories.
  7. **Coupons, Settings & Email Alerts:** Manage promo codes, toggle **Optional Delivery Fee** on/off, toggle individual **Email Alerts** on/off, customize Store UPI ID & Announcement Bar, and moderate reviews.
  8. **Theme Studio (Exclusive to `anuvarnika.sarees@gmail.com`):** Live color/font/radius customizer in the header that saves directly without redeploys.

### C. Backend & Deadlock-Safe Engine (`apps/api` & `packages/db`)
- **Integer Paise Math:** Eliminates rounding issues (`₹1 = 100 paise`).
- **Deadlock-Safe Stock Reservations:** Atomic conditional D1 updates lock `reserved_stock` for **15 minutes** on checkout and auto-release expired holds, logging every movement in `inventory_transactions`.
- **Automated Emails:** Transactional emails for OTP verification, Order Placed, Instant Admin Payment Alert, Payment Approved, Order Shipped (with AWB), and Order Delivered.

---

## 2. What Happens End-to-End (Order Lifecycle)

1. **Browse & Add to Bag:** Customer selects a saree variant, checks PIN serviceability, applies a coupon, and clicks **Proceed to UPI Payment**.
2. **Email OTP Verification:** Customer verifies their email via a 6-digit code; a secure `HttpOnly` session cookie is issued.
3. **Order Placed & 15-Minute Stock Hold:** Submitting the shipping form atomically reserves stock (`reserved_stock + qty`), sets order status to `awaiting_payment`, and emails order details.
4. **UPI Payment & UTR Submission:** Customer scans the UPI QR, pays directly to the store UPI ID, and submits their 12-digit UTR (+ optional receipt image). Duplicate UTRs are blocked (`409 Conflict`). Order status becomes `payment_submitted`, and an **instant alert** is sent to `anuvarnika.sarees@gmail.com`.
5. **Admin Verification:** Store owner checks bank credit and clicks **Approve & Confirm**. Real stock is deducted (`stock_qty - qty`), hold is cleared, status moves to `payment_verified`, and the customer receives a confirmation email. *(If rejected, stock hold is released back to inventory.)*
6. **Delhivery Dispatch & Direct Tracking Link:** Admin enters the Delhivery AWB ID (or parcel tracking link). The system automatically generates a direct official Delhivery tracking link (`https://www.delhivery.com/track/package/${awb}`) for the customer. Customers track their parcel directly on Delhivery's official portal with 1 tap from **My Orders** and **Order Details**, completely eliminating third-party tracking API dependencies and token costs.
7. **Post-Delivery Review:** Once `delivered`, the customer can submit a verified star rating and review.

---

## 3. Complete Configuration Reference

| Configuration / Secret | Where It Is Set | Purpose |
|---|---|---|
| `ENVIRONMENT` | `apps/api/wrangler.jsonc` (`development` / `uat` / `production`) | Controls environment behavior & HTTPS cookie flags |
| `ADMIN_EMAIL` | `apps/api/wrangler.jsonc` (`anuvarnika.sarees@gmail.com`) | Grants Admin Hub, payment alerts & exclusive Theme Studio access |
| `UPI_ID` | `wrangler.jsonc` & Admin Settings | Store UPI ID used to generate NPCI UPI QR codes |
| `SESSION_SECRET` | `wrangler secret put SESSION_SECRET` (32+ random chars) | Signs & secures session cookies (use separate keys for UAT & Prod) |
| `GMAIL_CLIENT_ID` / `GMAIL_CLIENT_SECRET` / `GMAIL_REFRESH_TOKEN` | `wrangler secret put ...` | Sends OTP & transactional order/shipping emails via Gmail REST API (zero domain cost) |
| `GMAIL_SENDER_EMAIL` / `GMAIL_SENDER_NAME` | `apps/api/wrangler.jsonc` (`anuvarnika.sarees@gmail.com`) | Sender identity for customer transactional emails |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_OWNER_CHAT_ID` | `wrangler secret put ...` | Sends instant Telegram Bot-Only UPI payment alerts with 1-tap deep link to store owner |
| `APP_BASE_URL` | `apps/api/wrangler.jsonc` (`https://anuvarnika-sarees.pages.dev`) | Base URL used to build `/admin/orders/:orderId?action=verify` Telegram deep links |
| `R2_PUBLIC_URL` | `apps/api/wrangler.jsonc` (`https://pub-7e615863837c4d948506a2c292d9c80c.r2.dev`) | Serves uploaded saree & receipt images directly from Cloudflare R2's global CDN |
| `CROSS_ORIGIN_COOKIES` | `apps/api/wrangler.jsonc` (`"true"` in UAT/Prod) | Enables `SameSite=None; Secure` cookies across `pages.dev` & `workers.dev` (paired with Bearer token fallback) |
| `VITE_API_URL` | `apps/web/.env.uat` / `.env.production` | Points the frontend build to the UAT or Production Worker API URL |
| `VITE_R2_PUBLIC_URL` | `apps/web/.env.production` | Resolves R2 asset paths directly against the public R2 CDN on the frontend |
| `DB` (D1 Binding) | `apps/api/wrangler.jsonc` (`anuvarnika-db-uat` / `-prod`) | Serverless SQLite database (23 tables) |
| `BUCKET` (R2 Binding) | `apps/api/wrangler.jsonc` (`anuvarnika-assets-uat` / `-prod`) | Stores saree photos & customer payment proof screenshots |

---

## 4. What We Need From the Client for Deployment

Please share or confirm the following items before we provision UAT and Production live:

1. **Cloudflare Account (Free Plan):**
   - A Cloudflare account (or invite/API token with Workers, Pages, D1, and R2 permissions) so all hosting, database, and image storage stay under your own zero-cost account.
   - *(Optional)* Custom domain name (e.g., `anuvarnikasarees.com`) added to Cloudflare DNS if you want a custom domain instead of `*.pages.dev`.
2. **Gmail REST API OAuth2 Credentials (`GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`):**
   - Zero domain cost: sends directly from `anuvarnika.sarees@gmail.com` via the official Gmail REST API.
   - Follow the step-by-step Google Cloud Console + OAuth Playground guide in [`README.md`](../README.md) (ensure the OAuth Consent Screen is published **In Production** so the refresh token does not expire after 7 days).
3. **Telegram Bot Owner Alerts (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_OWNER_CHAT_ID`):**
   - Message `@BotFather` on Telegram → `/newbot` → copy the Bot Token (`TELEGRAM_BOT_TOKEN`).
   - Send `/start` to your new bot, then get your numeric Chat ID (e.g., via `@userinfobot` or `getUpdates`) and set `TELEGRAM_OWNER_CHAT_ID`. Every UPI UTR submission sends an instant Telegram card with a 1-tap **Open & Approve Order** button.
4. **Delhivery Shipping (Zero API Token Needed):**
   - Ship using your existing Delhivery personal or merchant account.
   - Upon parcel booking, copy the Waybill / AWB Number (e.g., `1234567890123`) and paste it into **Admin Hub → Delhivery & Orders**.
   - The store automatically generates the direct official Delhivery tracking portal link (`https://www.delhivery.com/track/package/${awb}`) for customers on their **My Orders** screen.
5. **Official Business UPI & Contact Details:**
   - Exact **UPI ID** (e.g., `chitralaanusha@ybl`) and **Payee Name** to receive payments.
   - Official **Support Phone Number** & **Announcement Bar Message** (can also be edited anytime inside Admin Settings).
6. **Initial Saree Catalog (Optional for Launch):**
   - Production starts completely clean (`0` demo products). You can add your sarees directly after launch from **Admin Hub → Add New Saree**, or share photos, titles, prices, and stock counts if you want them pre-loaded.
