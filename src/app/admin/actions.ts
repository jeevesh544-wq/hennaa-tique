"use server";
// Every admin mutation lives here. Each action re-checks the admin session and role on the server —
// the middleware is only a first gate.
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z, ZodError } from "zod";
import type { AdminRole, OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { HttpError } from "@/lib/http";
import { slugify, toPaise } from "@/lib/format";
import { cancelOrder, refundOrder, updateOrderStatus } from "@/lib/orders";
import { recalcRating } from "@/lib/reviews";
import { computeMinPrice } from "@/lib/catalog";
import { refreshStorefront } from "@/lib/admin-products";

type Result = { ok: boolean; message: string } | null;

async function act(min: AdminRole, fn: (adminId: string) => Promise<string>): Promise<Result> {
  try {
    const admin = await requireAdmin(min);
    const message = await fn(admin.id);
    return { ok: true, message };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof HttpError) return { ok: false, message: e.message };
    if (e instanceof ZodError) return { ok: false, message: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
    if ((e as { code?: string }).code === "P2002") return { ok: false, message: "That value is already in use (must be unique)." };
    console.error("[admin action]", e);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || null;
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const money = (fd: FormData, k: string) => (str(fd, k) === "" ? null : toPaise(str(fd, k)));
const int = (fd: FormData, k: string) => (str(fd, k) === "" ? null : Math.trunc(Number(str(fd, k))));
const date = (fd: FormData, k: string) => (str(fd, k) ? new Date(str(fd, k)) : null);

// ── Products (quick actions; full edit is via /api/admin/products) ─────

export async function toggleProductFlag(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = str(fd, "id");
    const flag = z.enum(["isActive", "isFeatured", "isBestSeller"]).parse(str(fd, "flag"));
    const p = await prisma.product.findUniqueOrThrow({ where: { id } });
    await prisma.product.update({ where: { id }, data: { [flag]: !p[flag] } });
    refreshStorefront(p.slug);
    revalidatePath("/admin/products");
    return "Updated.";
  });
}

export async function adjustStock(_: Result, fd: FormData) {
  return act("STAFF", async (adminId) => {
    const productId = str(fd, "productId");
    const variantId = optStr(fd, "variantId");
    const stock = z.number().int().min(0).max(1_000_000).parse(int(fd, "stock"));
    const reason = str(fd, "reason") || "adjustment";
    let before = 0;
    let slug = "";
    if (variantId) {
      const v = await prisma.productVariant.findUniqueOrThrow({ where: { id: variantId }, include: { product: true } });
      if (v.productId !== productId) throw new HttpError(400, "Variant mismatch.");
      before = v.stock;
      slug = v.product.slug;
      await prisma.productVariant.update({ where: { id: variantId }, data: { stock } });
    } else {
      const p = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
      before = p.stock;
      slug = p.slug;
      await prisma.product.update({ where: { id: productId }, data: { stock } });
    }
    if (before !== stock) await prisma.inventoryLog.create({ data: { productId, variantId, change: stock - before, reason, reference: "Stock page", adminId } });
    refreshStorefront(slug);
    revalidatePath("/admin/inventory");
    return `Stock set to ${stock}.`;
  });
}

// ── Categories ───────────────────────────────────────────────────────

export async function saveCategory(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = optStr(fd, "id");
    const data = z
      .object({ name: z.string().min(2).max(80), description: z.string().max(500).nullable(), image: z.string().max(500).nullable(), parentId: z.string().nullable(), sortOrder: z.number().int(), isActive: z.boolean() })
      .parse({ name: str(fd, "name"), description: optStr(fd, "description"), image: optStr(fd, "image"), parentId: optStr(fd, "parentId"), sortOrder: int(fd, "sortOrder") ?? 0, isActive: bool(fd, "isActive") });
    if (id && data.parentId === id) throw new HttpError(400, "A category cannot be its own parent.");
    const slug = slugify(str(fd, "slug") || data.name);
    if (id) await prisma.category.update({ where: { id }, data: { ...data, slug } });
    else await prisma.category.create({ data: { ...data, slug } });
    refreshStorefront();
    revalidatePath("/admin/categories");
    return id ? "Category updated." : "Category created.";
  });
}

export async function deleteCategory(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = str(fd, "id");
    const [products, children] = await Promise.all([prisma.product.count({ where: { categoryId: id } }), prisma.category.count({ where: { parentId: id } })]);
    if (products || children) throw new HttpError(400, "Move its products and sub-categories first, or deactivate it instead.");
    await prisma.category.delete({ where: { id } });
    refreshStorefront();
    revalidatePath("/admin/categories");
    return "Category deleted.";
  });
}

// ── Orders ───────────────────────────────────────────────────────────

export async function setOrderStatus(_: Result, fd: FormData) {
  return act("STAFF", async () => {
    const id = str(fd, "id");
    const status = z.enum(["PLACED", "PAYMENT_CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"]).parse(str(fd, "status")) as OrderStatus;
    const trackingUrl = optStr(fd, "trackingUrl");
    if (trackingUrl && !/^https?:\/\//.test(trackingUrl)) throw new HttpError(400, "Tracking URL must start with http(s)://");
    await updateOrderStatus(id, status, { note: str(fd, "note"), courier: str(fd, "courier"), trackingNumber: str(fd, "trackingNumber"), trackingUrl: trackingUrl ?? undefined });
    revalidatePath(`/admin/orders/${id}`);
    revalidatePath("/admin/orders");
    return "Order updated and customer notified.";
  });
}

export async function adminCancelOrder(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = str(fd, "id");
    const reason = str(fd, "reason") || "Cancelled by store";
    const o = await cancelOrder(id, { by: "admin", reason, refund: bool(fd, "refund") });
    revalidatePath(`/admin/orders/${id}`);
    return o.paymentStatus === "REFUND_PENDING" || o.paymentStatus === "REFUNDED" ? "Order cancelled and refund initiated." : "Order cancelled and stock restored.";
  });
}

export async function adminRefund(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = str(fd, "id");
    const amount = z.number().int().positive().parse(money(fd, "amount"));
    await refundOrder(id, amount, str(fd, "reason") || "Refund by store");
    revalidatePath(`/admin/orders/${id}`);
    return "Refund recorded.";
  });
}

export async function saveOrderNotes(_: Result, fd: FormData) {
  return act("STAFF", async () => {
    const id = str(fd, "id");
    await prisma.order.update({ where: { id }, data: { notes: optStr(fd, "notes")?.slice(0, 2000) ?? null } });
    revalidatePath(`/admin/orders/${id}`);
    return "Notes saved.";
  });
}

// ── Customers ────────────────────────────────────────────────────────

export async function toggleCustomerBlock(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = str(fd, "id");
    const u = await prisma.user.findUniqueOrThrow({ where: { id } });
    await prisma.user.update({ where: { id }, data: { isBlocked: !u.isBlocked } });
    revalidatePath("/admin/customers");
    return u.isBlocked ? "Customer unblocked." : "Customer blocked and signed out.";
  });
}

// ── Coupons ──────────────────────────────────────────────────────────

export async function saveCoupon(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = optStr(fd, "id");
    const type = z.enum(["PERCENT", "FIXED", "FREE_SHIPPING"]).parse(str(fd, "type"));
    const rawValue = Number(str(fd, "value") || 0);
    const value = type === "FIXED" ? toPaise(rawValue) : Math.trunc(rawValue);
    if (type === "PERCENT" && (value < 1 || value > 90)) throw new HttpError(400, "Percentage must be between 1 and 90.");
    if (type === "FIXED" && value < 100) throw new HttpError(400, "Fixed discount must be at least ₹1.");
    const data = {
      code: z.string().regex(/^[A-Z0-9_-]{3,30}$/, "Use 3–30 letters, numbers, - or _").parse(str(fd, "code").toUpperCase()),
      description: optStr(fd, "description"),
      type,
      value,
      minOrderAmount: money(fd, "minOrderAmount") ?? 0,
      maxDiscount: money(fd, "maxDiscount"),
      usageLimit: int(fd, "usageLimit"),
      perUserLimit: int(fd, "perUserLimit"),
      startsAt: date(fd, "startsAt"),
      expiresAt: date(fd, "expiresAt"),
      isActive: bool(fd, "isActive"),
      showOnHomepage: bool(fd, "showOnHomepage"),
    };
    if (id) await prisma.coupon.update({ where: { id }, data });
    else await prisma.coupon.create({ data });
    revalidatePath("/admin/coupons");
    revalidatePath("/");
    return id ? "Coupon updated." : "Coupon created.";
  });
}

export async function deleteCoupon(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    await prisma.coupon.delete({ where: { id: str(fd, "id") } });
    revalidatePath("/admin/coupons");
    revalidatePath("/");
    return "Coupon deleted.";
  });
}

// ── Banners, testimonials, homepage text ─────────────────────────────

export async function saveBanner(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = optStr(fd, "id");
    const ctaHref = optStr(fd, "ctaHref");
    if (ctaHref && !ctaHref.startsWith("/") && !/^https:\/\//.test(ctaHref)) throw new HttpError(400, "Link must start with / or https://");
    const data = {
      title: z.string().min(2).max(120).parse(str(fd, "title")),
      subtitle: optStr(fd, "subtitle"),
      image: optStr(fd, "image"),
      ctaLabel: optStr(fd, "ctaLabel"),
      ctaHref,
      position: str(fd, "position") === "hero" ? "hero" : "promo",
      sortOrder: int(fd, "sortOrder") ?? 0,
      isActive: bool(fd, "isActive"),
    };
    if (id) await prisma.banner.update({ where: { id }, data });
    else await prisma.banner.create({ data });
    revalidatePath("/");
    revalidatePath("/admin/content");
    return "Banner saved.";
  });
}

export async function deleteBanner(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    await prisma.banner.delete({ where: { id: str(fd, "id") } });
    revalidatePath("/");
    revalidatePath("/admin/content");
    return "Banner deleted.";
  });
}

export async function saveTestimonial(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = optStr(fd, "id");
    const data = {
      name: z.string().min(2).max(80).parse(str(fd, "name")),
      location: optStr(fd, "location"),
      quote: z.string().min(10).max(600).parse(str(fd, "quote")),
      rating: z.number().int().min(1).max(5).parse(int(fd, "rating") ?? 5),
      sortOrder: int(fd, "sortOrder") ?? 0,
      isActive: bool(fd, "isActive"),
    };
    if (id) await prisma.testimonial.update({ where: { id }, data });
    else await prisma.testimonial.create({ data });
    revalidatePath("/");
    revalidatePath("/admin/content");
    return "Testimonial saved.";
  });
}

export async function deleteTestimonial(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    await prisma.testimonial.delete({ where: { id: str(fd, "id") } });
    revalidatePath("/");
    revalidatePath("/admin/content");
    return "Testimonial deleted.";
  });
}

export async function saveHomepage(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const value = {
      heroHeadline: z.string().min(3).max(140).parse(str(fd, "heroHeadline")),
      heroSubheadline: z.string().max(400).parse(str(fd, "heroSubheadline")),
      introTitle: z.string().max(140).parse(str(fd, "introTitle")),
      introText: z.string().max(2000).parse(str(fd, "introText")),
      announcement: z.string().max(200).parse(str(fd, "announcement")),
    };
    await prisma.setting.upsert({ where: { key: "homepage" }, update: { value }, create: { key: "homepage", value } });
    revalidatePath("/", "layout");
    return "Homepage content saved.";
  });
}

// ── Settings (owner only) ────────────────────────────────────────────

export async function saveSettings(_: Result, fd: FormData) {
  return act("OWNER", async () => {
    const url = z.string().url().or(z.literal(""));
    const store = {
      name: z.string().min(2).max(80).parse(str(fd, "name")),
      email: z.string().email().parse(str(fd, "email")),
      phone: z.string().max(30).parse(str(fd, "phone")),
      whatsapp: z.string().max(30).parse(str(fd, "whatsapp")),
      address: z.string().max(300).parse(str(fd, "address")),
      instagram: url.parse(str(fd, "instagram")),
      facebook: url.parse(str(fd, "facebook")),
      pinterest: url.parse(str(fd, "pinterest")),
    };
    const checkout = {
      codEnabled: bool(fd, "codEnabled"),
      codFee: money(fd, "codFee") ?? 0,
      codMaxOrder: money(fd, "codMaxOrder") ?? 0,
      domesticShippingFee: money(fd, "domesticShippingFee") ?? 0,
      freeShippingThreshold: money(fd, "freeShippingThreshold") ?? 0,
      internationalShippingFee: money(fd, "internationalShippingFee") ?? 0,
      reviewsAutoApprove: bool(fd, "reviewsAutoApprove"),
    };
    await prisma.$transaction([
      prisma.setting.upsert({ where: { key: "store" }, update: { value: store }, create: { key: "store", value: store } }),
      prisma.setting.upsert({ where: { key: "checkout" }, update: { value: checkout }, create: { key: "checkout", value: checkout } }),
    ]);
    revalidatePath("/", "layout");
    return "Settings saved.";
  });
}

// ── Reviews & messages ───────────────────────────────────────────────

export async function moderateReview(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = str(fd, "id");
    const op = z.enum(["approve", "hide", "delete"]).parse(str(fd, "op"));
    const r = await prisma.review.findUniqueOrThrow({ where: { id }, include: { product: true } });
    if (op === "delete") await prisma.review.delete({ where: { id } });
    else await prisma.review.update({ where: { id }, data: { isApproved: op === "approve" } });
    await recalcRating(r.productId);
    refreshStorefront(r.product.slug);
    revalidatePath("/admin/reviews");
    return op === "delete" ? "Review deleted." : op === "approve" ? "Review published." : "Review hidden.";
  });
}

export async function markMessage(_: Result, fd: FormData) {
  return act("MANAGER", async () => {
    const id = str(fd, "id");
    if (str(fd, "op") === "delete") await prisma.contactMessage.delete({ where: { id } });
    else await prisma.contactMessage.update({ where: { id }, data: { isRead: true } });
    revalidatePath("/admin/messages");
    return "Done.";
  });
}

/** Keeps minPrice correct if prices were edited outside the product form (e.g. Prisma Studio). */
export async function recomputePrices(_: Result) {
  return act("OWNER", async () => {
    const products = await prisma.product.findMany({ include: { variants: true } });
    for (const p of products) {
      await prisma.product.update({ where: { id: p.id }, data: { minPrice: computeMinPrice(p, p.variants) } });
    }
    refreshStorefront();
    return `Recomputed prices for ${products.length} products.`;
  });
}
