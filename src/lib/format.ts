// Client-safe formatting helpers. Money is always handled in paise (integers).

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inrExact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

export function formatMoney(paise: number, exact = false) {
  const rupees = paise / 100;
  return (exact || rupees % 1 !== 0 ? inrExact : inr).format(rupees);
}

export function toPaise(rupees: number | string) {
  return Math.round(Number(rupees) * 100);
}

export function discountPercent(price: number, salePrice?: number | null) {
  if (!salePrice || salePrice >= price) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}

export function formatDate(d: Date | string, withTime = false) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(d));
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting Payment",
  PLACED: "Order Placed",
  PAYMENT_CONFIRMED: "Payment Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  COD_PENDING: "Cash on Delivery",
  REFUND_PENDING: "Refund in progress",
  REFUNDED: "Refunded",
  PARTIALLY_REFUNDED: "Partially refunded",
};

export const TRACKING_STEPS = [
  "PLACED",
  "PAYMENT_CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
] as const;

/** Units a variant can be measured in (matches the VariantUnit enum in the database). */
export const VARIANT_UNITS = ["ML", "L", "G", "KG"] as const;
export type VariantUnit = (typeof VARIANT_UNITS)[number];
export const VARIANT_UNIT_LABEL: Record<VariantUnit, string> = { ML: "ml", L: "L", G: "g", KG: "kg" };

/** "250 ml", "1.5 kg". Returns null unless both parts are given. */
export function formatQuantity(quantity: number | string | null | undefined, unit: VariantUnit | null | undefined) {
  if (quantity === null || quantity === undefined || quantity === "" || !unit) return null;
  const n = Number(quantity);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `${Number(n.toFixed(3))} ${VARIANT_UNIT_LABEL[unit]}`;
}
