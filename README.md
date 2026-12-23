# Hennaa Tique — HennaaTique.com

Premium e-commerce website for Hennaa Tique organic henna and press-on nails.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · React Three Fiber (3D hero) · Framer Motion · Prisma + PostgreSQL (Supabase) · Razorpay · Nodemailer / Twilio · Cloudinary.

Full setup, admin creation, payments, domain and deployment steps are in **[SETUP.md](SETUP.md)**.

## Quick start (local)

```bash
npm install
cp .env.example .env          # fill in DATABASE_URL, DIRECT_URL, AUTH_SECRET, ADMIN_AUTH_SECRET
npm run db:migrate            # creates the tables
npm run db:seed               # sample categories, 30 products, coupons, banners
npm run admin:create -- --email you@hennaatique.com --name "Your Name" --role OWNER
npm run dev                   # http://localhost:3000  ·  admin at /admin
```

## What's inside

| Area | Where |
| --- | --- |
| Storefront pages | `src/app/(store)/…` — home, shop, collections, product, cart, checkout, confirmation, track, wishlist, account, auth, about, contact, FAQ, policies |
| Admin panel | `src/app/admin/…` — dashboard, products, orders, inventory, categories, customers, coupons, homepage & banners, reviews, messages, reports, settings |
| API | `src/app/api/…` — auth, cart, checkout, payments (verify + webhook), orders, wishlist, reviews, admin |
| Business logic | `src/lib/…` — `pricing.ts` (server-side totals), `orders.ts` (stock, status, refunds), `razorpay.ts`, `auth.ts`, `notify.ts` |
| Database schema | `prisma/schema.prisma`, sample data in `prisma/seed.ts` |
| 3D hero | `src/components/three/HeroScene.tsx` |

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript check |
| `npm run db:migrate` | Create a migration and apply it (development) |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Load sample data |
| `npm run admin:create` | Create or reset an admin account (the only way to add admins) |
| `npm run db:studio` | Browse the database |

## Sample coupons (from the seed)

`WELCOME10` 10% off (max ₹300, orders over ₹499) · `BRIDE500` ₹500 off orders over ₹2,999 · `FREESHIP` free delivery.

## Product images

The seed uses illustrated SVG product images in `public/products/`. Replace them with real photographs from **Admin → Products → Edit → Images** (uploads go to Cloudinary when configured).
jeevesh has reded this projet
