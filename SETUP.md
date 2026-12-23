# Hennaa Tique — Setup & Deployment Guide

Follow these steps in order. Steps 1–4 get the site running on your computer; 5–9 take it live on **HennaaTique.com**.

---

## 1. Requirements

- **Node.js 20 or newer** (https://nodejs.org → LTS installer). Check with `node -v`.
- A **PostgreSQL** database. Supabase's free plan is the easiest (step 2).
- For payments: a **Razorpay** account (step 5).

Install the project's packages from the project folder:

```bash
npm install
```

## 2. Database (Supabase)

1. Create a project at https://supabase.com (choose the Mumbai region for Indian customers). Save the database password.
2. Open **Project Settings → Database → Connection string → URI**.
3. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` — the **Transaction pooler** string (port **6543**) with `?pgbouncer=true&connection_limit=1` added at the end.
   - `DIRECT_URL` — the **Session/Direct** string (port **5432**). Used only to create tables.
4. Generate two different secrets and paste them into `AUTH_SECRET` and `ADMIN_AUTH_SECRET`:

   ```bash
   openssl rand -base64 48
   ```

5. Create the tables and load the sample catalogue (30 products, 15 categories, coupons, banners, testimonials):

   ```bash
   npm run db:migrate -- --name init
   npm run db:seed
   ```

   On a production database use `npm run db:deploy` (applies the existing migrations) instead of `db:migrate`.

Any other PostgreSQL host (Neon, Railway, AWS RDS, your own server) works the same way; set both URLs to the same connection string if there is no pooler.

## 3. Create the admin account

There is **no public admin sign-up**. Admins can only be created by someone with server access:

```bash
npm run admin:create -- --email owner@hennaatique.com --name "Owner Name" --role OWNER
```

You'll be asked for a password (at least 12 characters, typed hidden). Running the command again with the same email resets that admin's password and signs them out everywhere.

Roles:

| Role | Can do |
| --- | --- |
| `OWNER` | Everything, including website settings (delivery fees, COD) |
| `MANAGER` | Products, prices, orders, refunds, coupons, customers, homepage, reports |
| `STAFF` | View dashboard and products, update order status and stock |

To disable an admin, set `isActive` to false in `npm run db:studio` (or reset their password).

Sign in at **/admin** with the email or username (the part before `@` unless you passed `--username`).

## 4. Run it locally

```bash
npm run dev
```

Open http://localhost:3000 for the shop and http://localhost:3000/admin for the admin panel.
Without SMTP settings, order emails, password-reset links and SMS are printed in the terminal instead of being sent.

## 5. Razorpay payments (UPI, GPay, PhonePe, cards, net banking)

Card numbers and UPI credentials are entered only in Razorpay's secure checkout window. The website never sees or stores them; it stores only Razorpay's order and payment IDs.

1. Sign up at https://dashboard.razorpay.com and complete KYC (needed for live payments).
2. **Settings → API Keys → Generate Test Key.** Put the values in `RAZORPAY_KEY_ID` (`rzp_test_…`) and `RAZORPAY_KEY_SECRET`. The secret is used only on the server.
3. **Settings → Webhooks → Add New Webhook**
   - URL: `https://hennaatique.com/api/payments/webhook`
   - Secret: any long random string → also put it in `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`
   The webhook is what confirms an order as paid even if the customer closes the browser right after paying.
4. **Settings → Payment Capture:** set to *Automatic*. (The site also captures authorised payments itself as a fallback.)
5. Test with Razorpay's test UPI ID `success@razorpay` or their test cards (https://razorpay.com/docs/payments/payments/test-card-details/). No real money moves with test keys.
6. When ready to go live: generate **Live keys**, replace both key values, create the webhook again in Live mode, and redeploy. **Admin → Settings → Integrations** shows whether you are in test or live mode.

International cards: enable *International Payments* in the Razorpay dashboard so worldwide customers can pay.

**Cash on Delivery** is controlled from **Admin → Settings** (on/off, fee, maximum order value). It is offered only for Indian addresses.

**Refunds:** Admin → Orders → open an order → *Refund*. Refunds go back through Razorpay to the original payment method.

## 6. Email & SMS notifications

Customers get emails for order placed, payment confirmed, shipped (with tracking), out for delivery, delivered, cancelled and refunded. You get an alert at `ADMIN_NOTIFY_EMAIL` for every new order and contact message.

- **Email:** any SMTP service — Zoho Mail, Google Workspace (app password), Resend, Amazon SES, Brevo. Fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Set up SPF/DKIM for your domain with the provider so mail doesn't land in spam.
- **SMS (optional):** Twilio — fill `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`. (For Indian numbers you need DLT registration; you can swap in MSG91 or similar in `src/lib/notify.ts`.)

## 7. Product photos (Cloudinary) & Instagram

- **Cloudinary** (free plan is enough): copy Cloud name, API key and API secret into `CLOUDINARY_*`. Images uploaded in the admin are then stored on Cloudinary's CDN. Without it, uploads go to `public/uploads`, which works locally but is **not kept** on Vercel — so set Cloudinary up before going live.
- **Instagram feed (optional):** create a Meta app with *Instagram API with Instagram Login*, generate a long-lived token for @hennaa_tique and put it in `INSTAGRAM_ACCESS_TOKEN`. Tokens expire after 60 days; refresh them. Without a token the section shows product tiles linking to your Instagram.

## 8. Deploy (Vercel — recommended)

1. Put the project in a GitHub repository (private is fine).
2. At https://vercel.com → **Add New → Project** → import the repository. Framework: Next.js (auto-detected).
3. **Settings → Environment Variables:** add every variable from your `.env`, with:
   - `NEXT_PUBLIC_SITE_URL=https://hennaatique.com`
   - live Razorpay keys, SMTP, Cloudinary, `CRON_SECRET`
4. Deploy. Then apply the database tables to production once from your computer (with the production URLs in `.env`):

   ```bash
   npm run db:deploy
   npm run db:seed        # optional: sample products — skip if you'll add your own
   npm run admin:create -- --email owner@hennaatique.com --name "Owner" --role OWNER
   ```

5. **Unpaid-order clean-up:** online orders that are not paid within 45 minutes are cancelled and their stock released. This runs whenever an admin opens the dashboard and via the cron in `vercel.json` (daily on the free Hobby plan). For faster clean-up, on Vercel Pro change the schedule to `*/15 * * * *`, or use a free service like cron-job.org to call `https://hennaatique.com/api/cron/expire-orders` every 15 minutes with header `Authorization: Bearer <CRON_SECRET>`.

Other hosts (Railway, Render, a VPS with `npm run build && npm start`) work too; set the same variables.

## 9. Connect HennaaTique.com

1. In Vercel: **Project → Settings → Domains → Add** `hennaatique.com` and `www.hennaatique.com` (redirect www → root, or the other way round).
2. At your domain registrar (GoDaddy, Hostinger, Namecheap…), set the DNS records Vercel shows, normally:
   - `A` record, host `@` → `76.76.21.21`
   - `CNAME` record, host `www` → `cname.vercel-dns.com`
3. Wait for DNS to update (minutes to a few hours). Vercel issues the HTTPS certificate automatically.
4. Update the Razorpay webhook URL and `NEXT_PUBLIC_SITE_URL` if you used a temporary `.vercel.app` address before.

## 10. Before launch — checklist

- [ ] Replace sample products, prices and SVG images with your real catalogue (Admin → Products).
- [ ] Update store phone, email, WhatsApp, address and social links (Admin → Settings).
- [ ] Review the policy pages text: `src/app/(store)/privacy-policy`, `terms`, `shipping-returns`, and the FAQ.
- [ ] Delivery fees and COD settings (Admin → Settings).
- [ ] Live Razorpay keys + live webhook; place one real low-value order and refund it.
- [ ] SMTP working: test with “Forgot password”.
- [ ] Cloudinary configured.
- [ ] Remove or change the sample coupons (Admin → Coupons).
- [ ] Backups: Supabase takes daily backups on paid plans; otherwise schedule `pg_dump`.

## Security notes

- Passwords are hashed with bcrypt; sessions are signed, HTTP-only cookies. Customer and admin sessions use separate cookies and secrets. Changing a password signs out other devices.
- All prices, discounts, delivery fees and totals are calculated on the server from the database; the browser cannot change what is charged.
- An order is marked paid only after Razorpay's signature is verified and the payment is fetched from Razorpay's API (or a signed webhook arrives).
- Only admins (checked on every admin page, action and API) can change products, prices, stock, orders or settings. There is no admin registration page.
- Login, password reset, checkout and other forms are rate-limited; requests that change data must come from your own site.
- Keep `.env` private and never commit it. Secrets (`RAZORPAY_KEY_SECRET`, SMTP, Cloudinary secret, auth secrets) are only read on the server; only `RAZORPAY_KEY_ID` (which is public by design) reaches the browser.
- The in-memory rate limiter resets on each server instance; for heavy traffic, swap it for Upstash Redis in `src/lib/rate-limit.ts`.
