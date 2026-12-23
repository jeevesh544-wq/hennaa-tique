import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

/** Orders that count as a sale: paid online, or COD orders that weren't cancelled. */
export const SALE_WHERE: Prisma.OrderWhereInput = {
  status: { notIn: ["PENDING_PAYMENT", "CANCELLED", "REFUNDED"] },
  OR: [{ paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] } }, { paymentMethod: "COD" }],
};

export async function monthlyRevenue(months = 12) {
  const since = new Date();
  since.setMonth(since.getMonth() - (months - 1), 1);
  since.setHours(0, 0, 0, 0);
  const orders = await prisma.order.findMany({ where: { ...SALE_WHERE, createdAt: { gte: since } }, select: { createdAt: true, total: true } });
  const buckets = new Map<string, { month: string; revenue: number; orders: number }>();
  for (let i = 0; i < months; i++) {
    const d = new Date(since.getFullYear(), since.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    buckets.set(key, { month: d.toLocaleString("en-IN", { month: "short", year: "2-digit" }), revenue: 0, orders: 0 });
  }
  for (const o of orders) {
    const b = buckets.get(`${o.createdAt.getFullYear()}-${o.createdAt.getMonth()}`);
    if (b) {
      b.revenue += o.total;
      b.orders += 1;
    }
  }
  return [...buckets.values()];
}

export async function salesReport(from: Date, to: Date) {
  const where: Prisma.OrderWhereInput = { ...SALE_WHERE, createdAt: { gte: from, lte: to } };
  const orders = await prisma.order.findMany({
    where,
    select: { id: true, orderNumber: true, createdAt: true, total: true, discount: true, shippingFee: true, codFee: true, paymentMethod: true, preferredMethod: true, status: true, customerName: true, email: true, shipCountry: true, items: { select: { productId: true, name: true, quantity: true, lineTotal: true } } },
    orderBy: { createdAt: "asc" },
  });

  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const discounts = orders.reduce((s, o) => s + o.discount, 0);
  const days = new Map<string, { day: string; revenue: number; orders: number }>();
  for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
    const k = d.toISOString().slice(0, 10);
    days.set(k, { day: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), revenue: 0, orders: 0 });
  }
  const products = new Map<string, { name: string; quantity: number; revenue: number }>();
  const methods = new Map<string, number>();
  for (const o of orders) {
    const d = days.get(o.createdAt.toISOString().slice(0, 10));
    if (d) {
      d.revenue += o.total;
      d.orders += 1;
    }
    const m = o.paymentMethod === "COD" ? "Cash on Delivery" : (o.preferredMethod ?? "online").replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
    methods.set(m, (methods.get(m) ?? 0) + o.total);
    for (const i of o.items) {
      const k = i.productId ?? i.name;
      const p = products.get(k) ?? { name: i.name, quantity: 0, revenue: 0 };
      p.quantity += i.quantity;
      p.revenue += i.lineTotal;
      products.set(k, p);
    }
  }

  return {
    orders,
    revenue,
    discounts,
    count: orders.length,
    aov: orders.length ? Math.round(revenue / orders.length) : 0,
    daily: [...days.values()],
    topProducts: [...products.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    methods: [...methods.entries()].map(([name, value]) => ({ name, value })),
  };
}
