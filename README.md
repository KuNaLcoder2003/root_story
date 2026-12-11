# The Root Story — shop

Next.js 16 (App Router) + TypeScript + Supabase + Razorpay. The storefront keeps the landing page's design and animations (Framer Motion).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Needs Node 20.9 or newer.

Until you add your Supabase keys, the site runs in **demo mode**: the shop, product pages and jhola all work from the built-in catalogue, while accounts, checkout and the admin panel show a "connect Supabase" notice.

---

## 1. Connect Supabase (about 10 minutes)

Your project URL (`https://volskukapkqyxrivjube.supabase.co`) is already in `.env.local`.

1. **Keys.** Supabase → Project Settings → API. Copy into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the `anon` key (or the newer `sb_publishable_…` key)
   - `SUPABASE_SERVICE_ROLE_KEY`: the `service_role` key (or `sb_secret_…`). **Server-only, never share or commit it.**
2. **Database.** Supabase → SQL Editor → New query. Paste and run, in order:
   1. `supabase/migrations/0001_init.sql` (tables, security rules, storage bucket, payment functions)
   2. `supabase/migrations/0002_snack_range.sql` (the jowar puffs category and spinach colour)
   3. `supabase/migrations/0003_pack_options.sql` (pack counts for Pack of 2 / 3 / 4)
   4. `supabase/migrations/0004_makhana.sql` (the makhana category)
   5. `supabase/seed.sql` (3 flavours in packs of 2, 3 and 4, 4 combos, and 5 coming-soon products; it also archives the first peanut-butter and snack range)

   All are safe to run again.
3. **Auth URLs.** Supabase → Authentication → URL Configuration:
   - Site URL: `http://localhost:3000` (your real domain later)
   - Redirect URLs: add `http://localhost:3000/auth/callback` (and `https://YOUR-DOMAIN/auth/callback` later)
4. **Restart** `npm run dev`. The demo-mode bar disappears.
5. **Make yourself admin.** Sign up on the site, confirm your email, then run in the SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Refresh: an **Admin** link appears in the header (or go to `/admin`).

> **Email:** Supabase's built-in email sender is limited to a few emails an hour and is meant for testing. Before launch, set up custom SMTP (Authentication → Emails → SMTP), e.g. Resend, Postmark or Amazon SES.

## 2. Connect Razorpay (test mode)

1. Razorpay Dashboard → switch to **Test mode** → Account & Settings → API Keys → Generate.
2. In `.env.local`: `NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_…` and `RAZORPAY_KEY_SECRET=…`. Restart.
3. Pay with Razorpay's test details (Razorpay docs → "Test card details"), for example the UPI ID `success@razorpay`.

**Webhook (recommended).** If a customer closes the tab right after paying, the webhook still marks the order paid.
Razorpay → Webhooks → Add: URL `https://YOUR-DOMAIN/api/webhooks/razorpay`, events `payment.captured`, `payment.failed`, `order.paid`, and a secret you put in `RAZORPAY_WEBHOOK_SECRET`. For local testing, expose port 3000 with a tunnel (e.g. `cloudflared tunnel --url http://localhost:3000`).

**Going live:** swap in the live keys (`rzp_live_…`), set `NEXT_PUBLIC_SITE_URL` to your domain, add the live webhook, and fill in `SELLER_GSTIN`, `SELLER_ADDRESS`, `SELLER_FSSAI` and `GST_RATE_PERCENT` (confirm the rate with your CA).

---

## What's in it

**Shop:** landing page (products come from the database), product pages with photo gallery, back of pack and related products, "coming soon" products with a waitlist, the jhola (cart: saved in the browser, re-priced from the server on every visit, free-delivery meter), batch-drop sign-ups.

**Checkout:** choose or add an address → the server re-reads prices and stock, creates the order and a Razorpay order → Razorpay Checkout (UPI, cards, netbanking, wallets) → signature verified on the server → order confirmed. Closing the payment window keeps the order so the customer can pay later from their orders page.

**Accounts:** email + password sign-up with confirmation, sign in with an emailed link, forgot / reset password. Account pages: overview, orders with a delivery timeline, GST invoices (print or save as PDF), addresses, and settings (name, phone, email, password, marketing opt-in).

**Order tracking:** `/track`: order number + email, no login needed.

**Admin (`/admin`):** dashboard (to pack, in transit, 30-day sales, low stock), products (create/edit, photo upload to Supabase Storage, statuses, bulk status changes), **CSV import** for many products at once, **waitlist** (coming-soon products, who's waiting, launch, CSV export), orders (filter, search, move along packed → shipped → delivered with courier and tracking number, invoice).

### Product statuses

| Status | On the site | Can be bought |
|---|---|---|
| Draft | Hidden | No |
| Coming soon (waitlist) | Shown, with "Join the waitlist" | No |
| Live | Shown | Yes |
| Archived | Hidden (kept for order history) | No |

Import a batch as "Coming soon", collect sign-ups, then **Launch** each one from the Waitlist page and export the list to tell everyone.

### Order flow

`Awaiting payment` → `Confirmed` (paid, invoice number assigned, stock reduced) → `Packed` → `Shipped` → `Out for delivery` → `Delivered`. Admins can also cancel or mark refunded. **Refunds themselves are made in the Razorpay dashboard.** Allowed moves are enforced in the database. If stock goes below zero after a payment, the order is flagged "needs attention".

---

## Tests

```bash
npm test             # unit, API route and component tests (Vitest)
npm run test:e2e     # browser tests (Playwright). First time: npx playwright install chromium
npm run test:db      # database security tests on a throwaway local Postgres (needs Postgres 15+ installed)
npm run typecheck
```

- The e2e tests run the site in demo mode, so they need no secrets. To test real login and checkout too:
  `E2E_USE_ENV=1 E2E_EMAIL=test@you.com E2E_PASSWORD=… npm run test:e2e` (use a test customer account).
- The database tests check the row-level security rules: customers can't see each other's orders or addresses, can't make themselves admin, can't create or pay orders directly; payment confirmation is idempotent; order status moves are enforced; only admins upload photos.

---

## Where things live

```
src/
  app/
    (shop)/                 storefront pages (home, products, jhola, checkout, track, login…, account/)
    admin/                  admin panel + its server actions
    api/                    checkout, payment verify, Razorpay webhook, cart refresh, waitlist, sign-ups
    auth/                   email-link callback, sign out
    globals.css             all styles (landing styles + store/admin styles, same tokens)
  components/
    landing/                landing page sections (from the original design) + content.ts (page copy)
    account/ admin/ auth/ checkout/ product/
    store.tsx               jhola, drawer, toast
    ui.tsx                  form fields, alerts, badges
  lib/
    pricing.ts cart.ts      order maths and the jhola (pure, tested)
    checkout.server.ts      creates orders (server-side pricing)
    razorpay.ts             signatures + order creation
    webhook.server.ts       webhook handling (idempotent)
    validation.ts           every input schema (zod)
    supabase/               browser, server, service-role and proxy clients
    catalog-seed.json       starter products: demo mode AND the database seed
supabase/
  migrations/0001_init.sql  schema, security rules, storage, functions
  migrations/0002 to 0004   snack range, pack options, makhana
  seed.sql                  generated from catalog-seed.json (npm run db:seed-sql)
tests/db/                   database security tests
e2e/                        Playwright tests
```

**Common edits**
- Page copy (FAQs, announcements, Made in Jaipur, reviews): `src/components/landing/content.ts`
- Colours and fonts: the top of `src/app/globals.css`
- Delivery fee and free-delivery threshold: `SHIPPING_FEE_RUPEES`, `FREE_DELIVERY_FROM_RUPEES` in `.env.local`
- Products, prices, stock, photos: in `/admin`. Each pack size is its own product; snacks with the same name, tag and category show as one card with a Pack of 2 / 3 / 4 picker
- What's inside each combo: `COMBO_CONTENTS` in `src/components/landing/content.ts`. Build-your-own-box sells any mix as the cheapest set of pack options and combos that holds it (`src/lib/box.ts`)
- Coming soon section on the home page: set a product's status to Coming soon in `/admin`

## Not in this MVP (good next steps)

- Order confirmation and shipping emails to customers (Supabase only sends login emails). Add Resend/Postmark and send from `mark_order_paid` / status changes.
- Discount codes (the `discount_paise` column is ready).
- Automatic courier booking (Shiprocket/Delhivery API). Today the admin enters the AWB.
- Phone OTP login, rate limiting on public forms, and a job to cancel unpaid orders after a day.
- Generated database types (`supabase gen types typescript`).
