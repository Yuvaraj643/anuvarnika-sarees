# AnuVarnika Sarees — Client & Admin User Flows

**Authorized Store Admin Email:** `anuvarnika.sarees@gmail.com`

---

## 1. Client (Customer) End-to-End Flow

```
[Home / Storefront (/)]
   │
   ├─► [Sarees Page (/sarees)]
   │     ├─► Switch View: Instant Grid View or List Row View
   │     └─► Filter: Multi-Select Dynamic CMS Filters (e.g. Saree Type), Price Range & New Arrivals
   │
   ├─► [Gift Hampers (/hampers, /hampers/classic, /hampers/royal)]
   │     ├─► Browse Classic (₹2,000+), Royal (₹2,999+) & Occasion Filters (Birthday, Wedding, Anniversary, Festival, Just Because)
   │     ├─► [Hamper Detail (/hampers/:id)] → 4-Photo Gallery, Contents, Saree Variant, Bangle Size (2.2–2.8), Optional Gift Message
   │     └─► [Build Your Own Hamper (/hampers/customize)] → 5-Step Wizard → Request Customization / WhatsApp Quote (before payment)
   │
   ▼
[Product Detail Page (/saree/:slug)]
   ├─► Select Color Variant Swatch & View Live Stock ("In Stock", "On Hold" during unpaid checkout, "Sold Out" only after payment)
   ├─► Check Delivery PIN Code Serviceability & Shipping Fee
   └─► Add to Bag / Wishlist
          │
          ▼
[Your Saree Bag (Cart Drawer)]
   ├─► Adjust Quantities
   ├─► Apply Promo Coupon (e.g. FESTIVE10, WELCOME500)
   └─► Click "Proceed to UPI Payment"
          │
          ▼
[Checkout Step 1: Email Verification]
   ├─► Enter Email → Receive 6-Digit Verification Code
   └─► Verify Code → Secure Session Started
          │
          ▼
[Checkout Step 2: Shipping Address & 15-Min Stock Hold]
   ├─► Fill Delivery Address & Submit Order
   └─► Stock Atomically Reserved for 15 Minutes → Order Placed Email Sent
          │
          ▼
[Checkout Step 3: Direct UPI QR & UTR Submission]
   ├─► Scan UPI QR Code or Copy UPI ID (Exact INR Amount)
   ├─► Pay via GPay / PhonePe / Paytm
   └─► Enter 12-Digit Bank UTR Reference (+ Optional Screenshot)
          │
          ▼
[My Orders & Direct Delhivery Tracking]
   ├─► View Ordered Items (Image, Saree Title, Shade, Qty, Price)
   ├─► Receive Email when Admin Approves Payment
   ├─► Direct 1-Tap "Track on Delhivery" Redirection Link
   └─► Unlock "Write a Verified Review" Once Delivered
```

---

## 2. Admin (`anuvarnika.sarees@gmail.com`) End-to-End Flow

The Admin Command Hub uses a **full-width Left-Sidebar dashboard** unlocked when signed in as `anuvarnika.sarees@gmail.com`:

1. **Theme Studio (Header Icon — Restricted to `anuvarnika.sarees@gmail.com`)**:
   - Preview color palettes, fonts (`Playfair Display`, `Inter`, etc.), and border radius live and save directly to the store without redeploys.
2. **Analytics & Net Profit Trends**:
   - View Verified Revenue, Total Orders, **Sales & Net Profit Breakdown** (Gross Revenue − Product Cost − Delivery Cost − Other Charges = Net Profit & Margin %), **Per-Saree Net Profit Table**, Pending Approvals badge, Inventory Alerts, and **Store Traffic**.
   - Click any saree in **Most Viewed Sarees** or **Top Ordered Sarees** to open its product page, or click **Restock** on Low-Stock alerts.
3. **Pending UPI Approvals (Telegram Bot Deep-Link Flow)**:
   - Receive an instant **Telegram Bot Alert** with Order Number, Saree Details, `₹` Amount, UTR Reference, Customer Name & Phone, and a **1-tap `✅ Open & Approve Order`** button (`/admin/orders/:orderId?action=verify`), plus a matching notification in the Admin Hub bell.
   - Tapping the Telegram link while logged out redirects to `/admin/login?redirect=...` and returns straight to the highlighted verification card after Owner OTP login.
   - View uploaded payment screenshot, copy UTR, verify bank credit, and **Approve Payment** (commits real stock & emails customer) or **Reject Payment** (releases stock hold & emails customer rejection reason).
4. **Delhivery & Orders (With Payment & Delivery Filters)**:
   - Filter orders by **All**, **Payment Pending**, **Paid**, **Shipped**, **Delivered**, or **Failed**, and search by Order #, Name, Phone, Email, or UTR.
   - Admin enters the Delhivery AWB number (or courier tracking link) upon booking; customers tap **"Track on Delhivery ↗"** to redirect directly to Delhivery's live portal (`https://www.delhivery.com/track/package/${awbNumber}`).
5. **Saree Catalog & Dedicated Add / Edit Saree Page**:
   - Manage Pin-to-Top, Sold-Out toggle, Archive, or open the full-page **Add / Edit Saree** editor:
     - **Saree Photo (Upload or URL)** at the top of the editor for quick uploads.
     - **Multi-Select Storefront Filters** with inline `+ Add` value creation.
     - **Unit Cost & Net Profit Calculator** (Actual Saree Cost, Delivery Cost, Other Charges) with live profit preview.
     - Add or **Delete Variant** anytime.
6. **Filters CMS**:
   - Create custom filter types (e.g., `Saree Type`, `Fabric`, `Occasion`) and manage filter values reflected live on the `/sarees` multi-select storefront filters.
7. **Users & Orders**:
   - View all registered users, total orders, total spent, and expand any user to inspect their complete order history.
8. **Coupons & Offers**:
   - Create Percentage or Flat promo coupons, toggle **Active / Paused**, or delete coupons.
9. **Settings, Delivery Fee Toggle & Email Alerts**:
   - Live edit **Store UPI ID**, **Payee Name**, **Announcement Bar Message**, toggle **Optional Delivery Fee** on/off (or customize ₹0+), toggle individual **Email Alerts** (OTP, Order Placed, Payment Approved/Rejected, Shipped, Delivered), and moderate customer reviews (**Visible / Hidden**).
10. **Gift Hampers & Custom Requests**:
   - Create, edit, or archive Classic (`₹2,000+`) and Royal (`₹2,999+`) Gift Hampers (contents, occasions, variants, stock, dispatch time, packaging, and photos).
   - Review incoming **Custom Hamper Requests** (`CHR-...`) from the 5-step builder and update status (`New`, `Quoted`, `Confirmed`, `Cancelled`).
