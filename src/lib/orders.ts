// Order lifecycle: creation (with stock reservation), payment confirmation, cancellation,
// refunds and status updates. Every amount here comes from the server-side quote.
import crypto from "node:crypto";
import type { Order, OrderItem, OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "./db";
import { HttpError } from "./http";
import { quoteCart, type QuotedLine } from "./pricing";
import { getRazorpay, razorpayConfigured } from "./razorpay";
import { notifyOrderPlaced, notifyStatusChange } from "./notify";
import type { z } from "zod";
import type { checkoutSchema } from "./validation";

type Tx = Prisma.TransactionClient;
type CheckoutInput = z.infer<typeof checkoutSchema>;
type OrderWithItems = Order & { items: OrderItem[] };

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const bytes = crypto.randomBytes(6);
  const rand = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `HT${ymd}-${rand}`;
}

async function reserveStock(tx: Tx, lines: QuotedLine[], ref: string) {
  for (const l of lines) {
    const res = l.variantId
      ? await tx.productVariant.updateMany({ where: { id: l.variantId, stock: { gte: l.quantity } }, data: { stock: { decrement: l.quantity } } })
      : await tx.product.updateMany({ where: { id: l.productId, stock: { gte: l.quantity } }, data: { stock: { decrement: l.quantity } } });
    if (res.count === 0) throw new HttpError(409, `${l.name}${l.variantName ? ` (${l.variantName})` : ""} just sold out. Please update your cart.`);
    await tx.inventoryLog.create({ data: { productId: l.productId, variantId: l.variantId, change: -l.quantity, reason: "order", reference: ref } });
  }
}

async function releaseStock(tx: Tx, order: OrderWithItems, reason: string) {
  if (!order.stockReserved) return;
  for (const i of order.items) {
    if (!i.productId) continue;
    if (i.variantId) await tx.productVariant.updateMany({ where: { id: i.variantId }, data: { stock: { increment: i.quantity } } });
    else await tx.product.updateMany({ where: { id: i.productId }, data: { stock: { increment: i.quantity } } });
    const exists = await tx.product.count({ where: { id: i.productId } });
    if (exists) await tx.inventoryLog.create({ data: { productId: i.productId, variantId: i.variantId, change: i.quantity, reason, reference: order.orderNumber } });
  }
  await tx.order.update({ where: { id: order.id }, data: { stockReserved: false } });
}

async function recordSale(tx: Tx, order: OrderWithItems) {
  for (const i of order.items) {
    if (i.productId) await tx.product.updateMany({ where: { id: i.productId }, data: { salesCount: { increment: i.quantity } } });
  }
  if (order.couponCode && order.userId) {
    const coupon = await tx.coupon.findUnique({ where: { code: order.couponCode } });
    if (coupon) {
      const already = await tx.couponUsage.findUnique({ where: { orderId: order.id } });
      if (!already) {
        await tx.couponUsage.create({ data: { couponId: coupon.id, userId: order.userId, orderId: order.id } });
        await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      }
    }
  }
  if (order.userId) await tx.cartItem.deleteMany({ where: { cart: { userId: order.userId } } });
}

// ── Create ───────────────────────────────────────────────────────────

export async function createOrder(user: { id: string; name: string }, input: CheckoutInput) {
  const cod = input.paymentChoice === "cod";
  if (!cod && !razorpayConfigured()) {
    throw new HttpError(503, "Online payment is not configured yet. Please choose Cash on Delivery or contact us.");
  }
  const a = input.address;

  const { order, quote } = await prisma.$transaction(async (tx) => {
    const quote = await quoteCart({ items: input.items, couponCode: input.couponCode, country: a.country, userId: user.id, cod, db: tx });
    if (quote.lines.length === 0) throw new HttpError(400, "Your cart is empty.");
    if (quote.issues.length) throw new HttpError(409, `${quote.issues[0]} Please review your cart.`);
    if (input.couponCode && quote.couponError) throw new HttpError(400, quote.couponError);
    if (cod && !quote.codAvailable) throw new HttpError(400, "Cash on Delivery is not available for this order.");

    const orderNumber = newOrderNumber();
    await reserveStock(tx, quote.lines, orderNumber);

    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: user.id,
        email: input.email,
        phone: a.phone,
        customerName: a.fullName,
        shipLine1: a.line1,
        shipLine2: a.line2 || null,
        shipCity: a.city,
        shipState: a.state,
        shipCountry: a.country,
        shipPostalCode: a.postalCode,
        subtotal: quote.subtotal,
        discount: quote.discount,
        shippingFee: quote.shippingFee,
        codFee: quote.codFee,
        total: quote.total,
        couponCode: quote.coupon?.code ?? null,
        status: cod ? "PLACED" : "PENDING_PAYMENT",
        paymentStatus: cod ? "COD_PENDING" : "PENDING",
        paymentMethod: cod ? "COD" : "RAZORPAY",
        preferredMethod: input.paymentChoice,
        notes: input.notes || null,
        items: {
          create: quote.lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            name: l.name,
            variantName: l.variantName,
            image: l.image,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
            lineTotal: l.lineTotal,
            // Keep the nail design photos with the order item for good.
            customizationId: l.customization?.id ?? null,
            customImages: l.customization?.images.map((i) => i.token) ?? [],
            customNote: l.customization?.note ?? null,
          })),
        },
        events: { create: cod ? [{ status: "PLACED", note: "Cash on Delivery order placed" }] : [] },
      },
      include: { items: true },
    });

    if (cod) await recordSale(tx, order);
    return { order, quote };
  });

  if (cod) {
    await notifyOrderPlaced(order).catch((e) => console.error("[notify]", e));
    return { order, quote, razorpay: null };
  }

  // Online payment: create the matching Razorpay order. Amount comes from our DB, never the browser.
  try {
    const rzpOrder = await getRazorpay().orders.create({
      amount: order.total,
      currency: "INR",
      receipt: order.orderNumber,
      notes: { orderNumber: order.orderNumber, orderId: order.id },
    });
    await prisma.payment.create({
      data: { orderId: order.id, razorpayOrderId: rzpOrder.id, amount: order.total, currency: "INR", status: "PENDING" },
    });
    return { order, quote, razorpay: { orderId: rzpOrder.id, amount: order.total, currency: "INR" } };
  } catch (e) {
    console.error("[razorpay] order create failed", e);
    await cancelOrder(order.id, { by: "system", reason: "Payment gateway unavailable" }).catch(() => undefined);
    throw new HttpError(502, "We couldn't reach the payment gateway. Your order was not placed — please try again.");
  }
}

// ── Payment results ──────────────────────────────────────────────────

export async function markOrderPaid(p: { razorpayOrderId: string; razorpayPaymentId: string; method?: string | null; amount: number }) {
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: p.razorpayOrderId }, include: { order: { include: { items: true } } } });
  if (!payment) throw new HttpError(404, "Payment record not found.");
  if (payment.status === "PAID") return { order: payment.order, alreadyProcessed: true };
  if (p.amount !== payment.amount) {
    console.error(`[payment] amount mismatch for ${p.razorpayOrderId}: expected ${payment.amount}, got ${p.amount}`);
    throw new HttpError(400, "Payment amount mismatch. Please contact support.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const claim = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: { status: "PAID", razorpayPaymentId: p.razorpayPaymentId, method: p.method ?? null, errorCode: null, errorDescription: null },
    });
    if (claim.count === 0) return null; // another request (webhook / verify) got here first

    const order = payment.order;
    const events: { status: OrderStatus; note?: string }[] = [];
    let stockReserved = order.stockReserved;

    // A payment that lands after the order expired: try to take the stock again.
    if (order.status === "CANCELLED" && !order.stockReserved) {
      let ok = true;
      for (const i of order.items) {
        if (!i.productId) continue;
        const r = i.variantId
          ? await tx.productVariant.updateMany({ where: { id: i.variantId, stock: { gte: i.quantity } }, data: { stock: { decrement: i.quantity } } })
          : await tx.product.updateMany({ where: { id: i.productId, stock: { gte: i.quantity } }, data: { stock: { decrement: i.quantity } } });
        if (r.count === 0) ok = false;
      }
      stockReserved = true;
      events.push({ status: "PAYMENT_CONFIRMED", note: ok ? "Payment received after the order had expired — order restored." : "Payment received after expiry but some items are out of stock. Admin review needed." });
    } else {
      if (!["PLACED"].includes(order.status)) events.push({ status: "PLACED" });
      events.push({ status: "PAYMENT_CONFIRMED", note: p.method ? `Paid via ${p.method.toUpperCase()}` : undefined });
    }

    const nextStatus: OrderStatus = ["PENDING_PAYMENT", "PLACED", "CANCELLED"].includes(order.status) ? "PAYMENT_CONFIRMED" : order.status;
    const fresh = await tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: "PAID", status: nextStatus, cancelledAt: null, stockReserved, events: { create: events } },
      include: { items: true },
    });
    await recordSale(tx, fresh);
    return fresh;
  });

  if (updated) await notifyOrderPlaced(updated).catch((e) => console.error("[notify]", e));
  return { order: updated ?? payment.order, alreadyProcessed: !updated };
}

export async function markPaymentFailed(razorpayOrderId: string, razorpayPaymentId: string | null, code?: string, description?: string) {
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId } });
  if (!payment || payment.status === "PAID") return;
  await prisma.payment.update({
    where: { id: payment.id },
    data: { status: "FAILED", errorCode: code?.slice(0, 80), errorDescription: description?.slice(0, 300), razorpayPaymentId: razorpayPaymentId ?? undefined },
  });
  await prisma.order.updateMany({ where: { id: payment.orderId, status: "PENDING_PAYMENT" }, data: { paymentStatus: "FAILED" } });
}

// ── Cancel / refund ──────────────────────────────────────────────────

const CUSTOMER_CANCELLABLE: OrderStatus[] = ["PENDING_PAYMENT", "PLACED", "PAYMENT_CONFIRMED"];
const ADMIN_CANCELLABLE: OrderStatus[] = ["PENDING_PAYMENT", "PLACED", "PAYMENT_CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY"];

export function canCustomerCancel(status: OrderStatus) {
  return CUSTOMER_CANCELLABLE.includes(status);
}

export async function cancelOrder(orderId: string, opts: { by: "customer" | "admin" | "system"; reason?: string; refund?: boolean }) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
  if (!order) throw new HttpError(404, "Order not found.");
  const allowed = opts.by === "customer" ? CUSTOMER_CANCELLABLE : ADMIN_CANCELLABLE;
  if (!allowed.includes(order.status)) throw new HttpError(400, "This order can no longer be cancelled.");

  await prisma.$transaction(async (tx) => {
    await releaseStock(tx, order, "cancel");
    const usage = await tx.couponUsage.findUnique({ where: { orderId: order.id } });
    if (usage) {
      await tx.couponUsage.delete({ where: { id: usage.id } });
      await tx.coupon.update({ where: { id: usage.couponId }, data: { usedCount: { decrement: 1 } } });
    }
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        events: { create: { status: "CANCELLED", note: opts.reason ?? `Cancelled by ${opts.by}` } },
      },
    });
  });

  if (order.paymentStatus === "PAID" && opts.refund !== false) {
    await refundOrder(order.id, order.total, opts.reason ?? "Order cancelled").catch((e) => console.error("[refund]", e));
  }
  const fresh = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
  if (opts.by !== "system") await notifyStatusChange(fresh, opts.reason).catch(() => undefined);
  return fresh;
}

export async function refundOrder(orderId: string, amount: number, reason: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { payments: true, refunds: true } });
  if (!order) throw new HttpError(404, "Order not found.");
  const refunded = order.refunds.filter((r) => r.status !== "failed").reduce((s, r) => s + r.amount, 0);
  const remaining = order.total - refunded;
  if (amount <= 0 || amount > remaining) throw new HttpError(400, `Refund amount must be between ₹1 and ${(remaining / 100).toFixed(2)}.`);

  const paid = order.payments.find((p) => p.status === "PAID" && p.razorpayPaymentId);
  let razorpayRefundId: string | null = null;
  let status = "manual";
  if (order.paymentMethod === "RAZORPAY") {
    if (!paid?.razorpayPaymentId) throw new HttpError(400, "No captured online payment found for this order.");
    const refund = await getRazorpay().payments.refund(paid.razorpayPaymentId, { amount, notes: { orderNumber: order.orderNumber, reason: reason.slice(0, 200) } });
    razorpayRefundId = refund.id;
    status = refund.status === "processed" ? "processed" : "pending";
  }
  const full = refunded + amount >= order.total;
  await prisma.$transaction([
    prisma.refund.create({ data: { orderId, paymentId: paid?.id, amount, reason, razorpayRefundId, status } }),
    prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: full ? (status === "processed" || status === "manual" ? "REFUNDED" : "REFUND_PENDING") : "PARTIALLY_REFUNDED",
        status: full ? "REFUNDED" : order.status,
        events: full ? { create: { status: "REFUNDED", note: `Refund of ₹${(amount / 100).toFixed(2)} ${status === "manual" ? "recorded" : "initiated"}` } } : undefined,
      },
    }),
  ]);
}

// ── Admin status updates ─────────────────────────────────────────────

const FLOW: OrderStatus[] = ["PLACED", "PAYMENT_CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  opts: { note?: string; courier?: string; trackingNumber?: string; trackingUrl?: string },
) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new HttpError(404, "Order not found.");
  if (status === "CANCELLED" || status === "REFUNDED") throw new HttpError(400, "Use the cancel or refund actions for this.");
  if (["CANCELLED", "REFUNDED", "PENDING_PAYMENT"].includes(order.status)) throw new HttpError(400, "This order's status cannot be changed.");
  if (order.paymentMethod === "RAZORPAY" && order.paymentStatus !== "PAID") throw new HttpError(400, "Payment for this order is not confirmed.");
  if (FLOW.indexOf(status) < FLOW.indexOf(order.status)) throw new HttpError(400, "Order status can only move forward.");

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status,
      courier: opts.courier || order.courier,
      trackingNumber: opts.trackingNumber || order.trackingNumber,
      trackingUrl: opts.trackingUrl || order.trackingUrl,
      // COD orders are paid when delivered
      paymentStatus: status === "DELIVERED" && order.paymentMethod === "COD" ? "PAID" : order.paymentStatus,
      events: status !== order.status ? { create: { status, note: opts.note || null } } : undefined,
    },
  });
  if (status !== order.status) await notifyStatusChange(updated, opts.note).catch(() => undefined);
  return updated;
}

// ── Housekeeping ─────────────────────────────────────────────────────

/** Releases stock held by online orders that were never paid. Safe to call often. */
export async function expireStaleOrders(olderThanMinutes = 45) {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60 * 1000);
  const stale = await prisma.order.findMany({
    where: { status: "PENDING_PAYMENT", createdAt: { lt: cutoff } },
    include: { payments: true },
    take: 50,
  });
  let expired = 0;
  for (const o of stale) {
    // Double-check with Razorpay in case a webhook was missed.
    const pay = o.payments.find((p) => p.razorpayOrderId);
    if (pay?.razorpayOrderId && razorpayConfigured()) {
      try {
        const res = (await getRazorpay().orders.fetchPayments(pay.razorpayOrderId)) as unknown as {
          items: { id: string; status: string; method: string; amount: number | string }[];
        };
        const captured = res.items.find((i) => i.status === "captured");
        if (captured) {
          await markOrderPaid({ razorpayOrderId: pay.razorpayOrderId, razorpayPaymentId: captured.id, method: captured.method, amount: Number(captured.amount) });
          continue;
        }
      } catch (e) {
        console.error("[expire] razorpay lookup failed", (e as Error).message);
        continue;
      }
    }
    await cancelOrder(o.id, { by: "system", reason: "Payment was not completed in time" });
    expired++;
  }
  return expired;
}
