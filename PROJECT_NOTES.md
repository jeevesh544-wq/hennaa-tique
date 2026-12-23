# Hennaa Tique (HennaaTique.com) — Project Notes

Everything about how this website was built, tested and what to do next. Keep this file with the project folder.

- **Built:** 12 December 2026
- **Detailed setup guide:** [SETUP.md](SETUP.md) (database, admin, Razorpay, email/SMS, images, deploy, domain)
- **Quick reference:** [README.md](README.md)

---

## 1. What the website is

A premium e-commerce website for Hennaa Tique, which sells organic henna and press-on nails to customers worldwide. It has a luxury, feminine design and a 3D homepage.

- **Brand colours (from the logo):** Plum `#7A1452`, Rose `#E26C9C`, Blush `#F9E9F0`, Wine `#4A1236`, Charcoal `#2C2C2C`, White `#FFFCFD`. Green `#2E6B4F` is used only for success messages. Tailwind names: `plum`, `rose`, `blush`, `wine`, `forest`.
- **Fonts:** Playfair Display for headings, Poppins for body text
- **Logo:** `public/brand/logo.png` is the original company logo, used unchanged throughout

## 2. Technology

| Part | Used |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling / animation | Tailwind CSS, Framer Motion, Lenis smooth scroll |
| 3D | React Three Fiber + drei + three.js (henna cone and nails in the homepage hero) |
| Database | PostgreSQL through Prisma (works with Supabase) |
| Payments | Razorpay: UPI, Google Pay, PhonePe, credit/debit cards, net banking, plus optional Cash on Delivery |
| Email / SMS | Nodemailer (any SMTP) and Twilio (optional) |
| Image storage | Cloudinary (optional; local folder in development) |
| Charts | Recharts (admin dashboard and reports) |
| Validation / auth | Zod, bcrypt password hashing, signed JWT cookies (jose) |

## 3. Pages

**Storefront**

| Page | Address |
| --- | --- |
| Home | `/` |
| Shop all (search, filters, sort, pagination) | `/shop` |
| Henna collection | `/collections/henna` |
| Press-on nails collection | `/collections/press-on-nails` |
| Product details | `/product/[slug]` |
| Cart | `/cart` |
| Checkout | `/checkout` |
| Order confirmation | `/order/confirmation/[orderNumber]` |
| Track order | `/track` |
| Wishlist | `/wishlist` |
| Login, register, forgot and reset password | `/login`, `/register`, `/forgot-password`, `/reset-password` |
| My account: profile, orders, order detail, addresses | `/account`, `/account/orders`, `/account/orders/[orderNumber]`, `/account/addresses` |
| About | `/about` |
| Contact | `/contact` |
| FAQ | `/faq` |
| Privacy policy, terms, shipping and returns | `/privacy-policy`, `/terms`, `/shipping-returns` |

**Admin panel (`/admin`)**

| Section | Address |
| --- | --- |
| Login, forgot and reset password (no public sign-up) | `/admin/login` |
| Dashboard: revenue, orders, products, customers, pending orders, low stock, charts | `/admin` |
| Orders: filters, status updates with courier and tracking, cancel, refund, notes | `/admin/orders` |
| Products: add, edit, delete, images, variants (size and colour), prices, discounts | `/admin/products` |
| Stock / inventory | `/admin/inventory` |
| Categories (add your own, nested) | `/admin/categories` |
| Customers (view, block) | `/admin/customers` |
| Coupons | `/admin/coupons` |
| Homepage text, offer banners, testimonials | `/admin/content` |
| Reviews moderation | `/admin/reviews` |
| Contact messages | `/admin/messages` |
| Sales reports and CSV export | `/admin/reports` |
| Settings: store details, delivery fees, COD on/off, integrations status (owner only) | `/admin/settings` |

**Admin roles**

- **OWNER:** can do everything.
- **MANAGER:** products, prices, orders, refunds, coupons, content and reports.
- **STAFF:** order status and stock.

## 4. Categories in the sample data

- **Henna:** Premium Henna Cones, Organic Henna Products, Bridal Henna Collections, Henna Accessories, Henna Kits, Special Henna Collections
- **Press-On Nails:** Luxury, Bridal, Party Wear, Everyday, Custom Designed, Seasonal Collections, Nail Application Kits

The sample data also includes:

- 30 sample products with prices, discounts, stock, variants and ratings
- Generated illustrated images in `public/products/`. Replace these with real photos.
- **Coupons:**
  - `WELCOME10`: 10% off, up to ₹300, on orders over ₹499
  - `BRIDE500`: ₹500 off orders over ₹2,999
  - `FREESHIP`: free delivery

## 5. How orders and payments work

1. The customer adds items to the cart. The cart is saved in the browser and synced to their account when they log in.
2. Checkout requires login. The server recalculates every price, discount, delivery fee and COD fee from the database, so the browser can't change what is charged.
3. **Online payment:**
   - The server creates a Razorpay order and the customer pays in Razorpay's own secure window.
   - The site verifies the Razorpay signature and fetches the payment from Razorpay before marking the order paid.
   - The Razorpay webhook (`/api/payments/webhook`) also confirms payments, for example if the customer closes the browser right after paying.
4. Card and UPI details never touch the website and are never stored. Only Razorpay's order and payment IDs are saved.
5. Payments are never simulated. Without Razorpay keys, online payment is refused with a message.
6. **Stock:** stock is reserved when an order is placed. Unpaid online orders are cancelled after 45 minutes and their stock is released (`/api/cron/expire-orders`).
7. **Order IDs and tracking:** order numbers look like `HT261212-SZ7L4Q`. The tracking timeline goes Order Placed → Payment Confirmed (shown as "Order Confirmed" for COD) → Processing → Shipped → Out for Delivery → Delivered.
8. **Notifications:** customers get email (and SMS if set up) for each status change. The admin gets an email for each new order and contact message.
9. **Customer cancellations:** customers can cancel before shipping. Paid orders are refunded through Razorpay by the admin.

## 6. Security built in

- Passwords are hashed with bcrypt.
- Customers and admins use separate login cookies and separate secrets. Changing a password signs out other devices.
- Every admin page, action and API checks the admin's role. There is no admin registration page; admins are created only with `npm run admin:create` on the server.
- Requests that change data must come from the site itself; requests from other websites are blocked.
- Login, password reset, checkout and similar forms are rate-limited.
- Secret keys are read only on the server. Only the public Razorpay key ID reaches the browser.
- CSV export guards against spreadsheet formula injection. Uploaded images are checked by their file contents.

## 7. What was tested (12 Dec 2026, on a local test database)

**Setup**

- `npm install` and the TypeScript check passed after fixing 2 small type errors.
- The production build (`npm run build`) succeeds.
- Database tables were created and the sample data loaded.

**Storefront**

- The homepage and 3D hero render with no console errors.
- Product page: choosing a size and adding to the cart works.
- In the cart, coupon `WELCOME10` gave the correct totals.
- Registering an account returns the customer to checkout.

**Payments and orders**

- With no Razorpay keys, online payment is refused, no order is created and nothing is marked paid.
- A Cash on Delivery order was placed:
  - the ₹49 COD fee was added and a unique order number was created;
  - stock went down by one and coupon use was recorded;
  - confirmation email and SMS were produced. They're only logged because SMTP and Twilio aren't set up yet.

**Admin**

- Admin login works, and the dashboard shows the stats, chart and low-stock list.
- Admin changed the order to Shipped with a courier and tracking number. The change shows in the customer's account and on the public Track Order page.
- All storefront and admin pages load without server errors.

**Security checks**

All of these were blocked:

- admin pages, admin APIs and the CSV export without logging in;
- requests sent from another website;
- a fake webhook;
- the clean-up job without its secret;
- a wrong admin password.

A signed-in customer can't open /admin.

**Fixes made after testing**

- On phones, the shop and collection pages were wider than the screen. Fixed.
- COD orders no longer say "Paid" before the cash is collected.
- COD orders show "Order Confirmed" instead of "Payment Confirmed" on the timeline.
- The admin order-status form now refreshes after saving.
- The seed and create-admin scripts now read `.env` themselves.

**Not tested yet, because it needs your accounts:**

- a real Razorpay payment, refunds and the webhook (use Razorpay test keys first);
- real email and SMS sending;
- Cloudinary image uploads.

## 8. How to run it on your computer

1. Install **Node.js 20 LTS** from https://nodejs.org. It wasn't installed on this Mac before; a temporary copy was used for testing.
2. In the project folder, install the packages:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` and `ADMIN_AUTH_SECRET`. A free Supabase database works; see SETUP.md section 2.
4. Create the tables and load the sample data:

   ```bash
   npm run db:migrate -- --name init
   ```

   ```bash
   npm run db:seed
   ```

5. Create your admin account:

   ```bash
   npm run admin:create -- --email you@hennaatique.com --name "Your Name" --role OWNER
   ```

6. Start the site:

   ```bash
   npm run dev
   ```

   Then open http://localhost:3000, and http://localhost:3000/admin for the admin panel.

**About the existing `.env` file:** it was made for the temporary test database, which won't exist on your computer.

- Change `DATABASE_URL` and `DIRECT_URL` to your own database.
- The test logins (`admin@hennaatique.test` and `priya@hennaatique.test`) and their passwords are stored in it. They exist only in that temporary test database.
- Never upload `.env` anywhere public.

## 9. Going live: checklist

- [ ] Create a Supabase (or other PostgreSQL) database and run `npm run db:deploy`.
- [ ] Create the real OWNER admin with `npm run admin:create`.
- [ ] Razorpay: complete KYC, add API keys, create the webhook (`https://hennaatique.com/api/payments/webhook` with events `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`), turn on auto-capture and international payments.
- [ ] Set up SMTP email (and SPF/DKIM for the domain). Twilio SMS is optional.
- [ ] Set up Cloudinary for product photos. Uploads to the local folder are not kept on Vercel.
- [ ] Deploy on Vercel with all environment variables, and `NEXT_PUBLIC_SITE_URL=https://hennaatique.com`.
- [ ] Connect the domain: `A @ → 76.76.21.21`, `CNAME www → cname.vercel-dns.com`.
- [ ] Replace sample products, prices and images, and the store phone, email and address.
- [ ] Review the policy pages, FAQ, delivery fees and COD settings.
- [ ] Remove or change the sample coupons.
- [ ] Place one real low-value order and refund it.

## 10. Where things are in the code

| What | Where |
| --- | --- |
| Storefront pages | `src/app/(store)/` |
| Admin pages | `src/app/admin/(panel)/`, login pages in `src/app/admin/(auth)/` |
| Admin save/delete actions | `src/app/admin/actions.ts` |
| APIs | `src/app/api/` |
| Price calculation | `src/lib/pricing.ts` |
| Orders, stock, refunds, status | `src/lib/orders.ts` |
| Razorpay | `src/lib/razorpay.ts`, `src/lib/razorpay-client.ts`, `src/app/api/payments/` |
| Login and roles | `src/lib/auth.ts`, `src/middleware.ts` |
| Emails and SMS text | `src/lib/notify.ts` |
| Default store settings and homepage text | `src/lib/settings.ts` |
| Database structure | `prisma/schema.prisma` |
| Sample data | `prisma/seed.ts` |
| Create admin script | `scripts/create-admin.ts` |
| 3D hero | `src/components/three/HeroScene.tsx` |
| Colours and fonts | `tailwind.config.ts`, `src/app/globals.css` |
| Product image generator (sample art) | `scripts/generate_product_art.py` |
