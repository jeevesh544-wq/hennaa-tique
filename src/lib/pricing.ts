// Server-side cart pricing. The browser only ever sends product ids, variant ids and quantities;
// every price, discount, shipping fee and total is calculated here from the database.
import type { Coupon, Prisma } from "@prisma/client";
import { customizationView, type CustomizationView } from "./nail-customizations";
import { prisma } from "./db";
import { getSettings } from "./settings";

export type CartLineInput = { productId: string; variantId?: string | null; customizationId?: string | null; quantity: number };

export type QuotedLine = {
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  variantName: string | null;
  image: string | null;
  unitPrice: number; // what the customer pays per unit
  regularPrice: number; // MRP per unit
  quantity: number;
  lineTotal: number;
  available: number;
  options: { id: string; name: string; inStock: boolean }[]; // other variants the shopper can switch to
  customization: CustomizationView | null; // the shopper's nail design photos for this line
};

export type Quote = {
  lines: QuotedLine[];
  issues: string[];
  mrpTotal: number;
  productSavings: number;
  subtotal: number;
  coupon: { code: string; description: string | null; discount: number } | null;
  couponError: string | null;
  discount: number;
  shippingFee: number;
  codFee: number;
  codAvailable: boolean;
  freeShippingThreshold: number;
  total: number;
  itemCount: number;
};

export function isIndia(country?: string | null) {
  return !country || /^(in|ind|india|bharat)$/i.test(country.trim());
}

export function effectivePrice(
  product: { price: number; salePrice: number | null },
  variant?: { price: number | null; salePrice: number | null } | null,
) {
  if (variant?.price != null) return { unit: variant.salePrice ?? variant.price, regular: variant.price };
  return { unit: product.salePrice ?? product.price, regular: product.price };
}

export async function validateCoupon(
  code: string,
  subtotal: number,
  userId: string | null | undefined,
  db: Prisma.TransactionClient = prisma,
): Promise<{ coupon: Coupon | null; error: string | null }> {
  const coupon = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  const now = new Date();
  if (!coupon || !coupon.isActive) return { coupon: null, error: "This coupon code is not valid." };
  if (coupon.startsAt && coupon.startsAt > now) return { coupon: null, error: "This coupon is not active yet." };
  if (coupon.expiresAt && coupon.expiresAt < now) return { coupon: null, error: "This coupon has expired." };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return { coupon: null, error: "This coupon has reached its usage limit." };
  if (subtotal < coupon.minOrderAmount)
    return { coupon: null, error: `Add items worth ₹${((coupon.minOrderAmount - subtotal) / 100).toFixed(0)} more to use this coupon.` };
  if (coupon.perUserLimit != null) {
    if (!userId) return { coupon, error: null }; // checked again at checkout, where login is required
    const used = await db.couponUsage.count({ where: { couponId: coupon.id, userId } });
    if (used >= coupon.perUserLimit) return { coupon: null, error: "You have already used this coupon." };
  }
  return { coupon, error: null };
}

export function couponDiscount(coupon: Coupon, subtotal: number) {
  if (coupon.type === "PERCENT") {
    const d = Math.floor((subtotal * coupon.value) / 100);
    return Math.min(d, coupon.maxDiscount ?? d, subtotal);
  }
  if (coupon.type === "FIXED") return Math.min(coupon.value, subtotal);
  return 0;
}

export async function quoteCart(opts: {
  items: CartLineInput[];
  couponCode?: string | null;
  country?: string | null;
  userId?: string | null;
  cod?: boolean;
  db?: Prisma.TransactionClient;
}): Promise<Quote> {
  const db = opts.db ?? prisma;
  const { checkout } = await getSettings();
  const issues: string[] = [];

  // merge duplicates
  const merged = new Map<string, CartLineInput>();
  for (const it of opts.items) {
    const key = `${it.productId}:${it.variantId ?? ""}:${it.customizationId ?? ""}`;
    const prev = merged.get(key);
    merged.set(key, { ...it, quantity: Math.min(20, (prev?.quantity ?? 0) + it.quantity) });
  }
  const items = [...merged.values()];

  const products = await db.product.findMany({
    where: { id: { in: items.map((i) => i.productId) } },
    include: { variants: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  // Nail design photos belong to the signed-in shopper who uploaded them.
  const customizationIds = [...new Set(items.map((i) => i.customizationId).filter(Boolean))] as string[];
  const customizations = customizationIds.length && opts.userId ? await db.nailCustomization.findMany({ where: { id: { in: customizationIds }, userId: opts.userId } }) : [];
  const designById = new Map(customizations.map((c) => [c.id, c]));

  const lines: QuotedLine[] = [];
  for (const it of items) {
    const p = byId.get(it.productId);
    if (!p || !p.isActive) {
      issues.push("An item in your cart is no longer available and was removed.");
      continue;
    }
    const activeVariants = p.variants.filter((v) => v.isActive);
    let variant = null as (typeof p.variants)[number] | null;
    if (activeVariants.length > 0) {
      variant = activeVariants.find((v) => v.id === it.variantId) ?? null;
      if (!variant) {
        issues.push(`Please choose an option for ${p.name}.`);
        continue;
      }
    }
    let customization: CustomizationView | null = null;
    if (it.customizationId) {
      const design = designById.get(it.customizationId);
      if (!opts.userId) {
        issues.push(`Please sign in to keep your nail design photos for ${p.name}.`);
        continue;
      }
      if (!design || design.productId !== p.id) {
        issues.push(`A nail design for ${p.name} is no longer available and was removed.`);
        continue;
      }
      if (!p.customNailsEnabled) {
        issues.push(`Customization is no longer offered for ${p.name}.`);
        continue;
      }
      customization = customizationView(design);
    }
    const available = variant ? variant.stock : p.stock;
    if (available <= 0) {
      issues.push(`${p.name}${variant ? ` (${variant.name})` : ""} is out of stock.`);
      continue;
    }
    let quantity = it.quantity;
    if (quantity > available) {
      issues.push(`Only ${available} left of ${p.name}${variant ? ` (${variant.name})` : ""}; quantity updated.`);
      quantity = available;
    }
    const { unit, regular } = effectivePrice(p, variant);
    lines.push({
      productId: p.id,
      variantId: variant?.id ?? null,
      slug: p.slug,
      name: p.name,
      variantName: variant?.name ?? null,
      image: p.images[0]?.url ?? null,
      unitPrice: unit,
      regularPrice: regular,
      quantity,
      lineTotal: unit * quantity,
      available,
      options: activeVariants.map((v) => ({ id: v.id, name: v.name, inStock: v.stock > 0 })),
      customization,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const mrpTotal = lines.reduce((s, l) => s + l.regularPrice * l.quantity, 0);

  let coupon: Quote["coupon"] = null;
  let couponError: string | null = null;
  let freeShippingCoupon = false;
  if (opts.couponCode && subtotal > 0) {
    const res = await validateCoupon(opts.couponCode, subtotal, opts.userId, db);
    if (res.coupon) {
      const d = couponDiscount(res.coupon, subtotal);
      coupon = { code: res.coupon.code, description: res.coupon.description, discount: d };
      freeShippingCoupon = res.coupon.type === "FREE_SHIPPING";
    } else couponError = res.error;
  }
  const discount = coupon?.discount ?? 0;
  const afterDiscount = subtotal - discount;

  const domestic = isIndia(opts.country);
  let shippingFee = 0;
  if (lines.length > 0 && !freeShippingCoupon) {
    if (domestic) shippingFee = afterDiscount >= checkout.freeShippingThreshold ? 0 : checkout.domesticShippingFee;
    else shippingFee = checkout.internationalShippingFee;
  }

  const codAvailable = checkout.codEnabled && domestic && afterDiscount + shippingFee <= checkout.codMaxOrder;
  const codFee = opts.cod && codAvailable ? checkout.codFee : 0;

  return {
    lines,
    issues,
    mrpTotal,
    productSavings: mrpTotal - subtotal,
    subtotal,
    coupon,
    couponError,
    discount,
    shippingFee,
    codFee,
    codAvailable,
    freeShippingThreshold: checkout.freeShippingThreshold,
    total: afterDiscount + shippingFee + codFee,
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
  };
}
