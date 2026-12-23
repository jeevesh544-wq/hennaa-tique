import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { razorpayMethodFor } from "@/lib/razorpay";

type Ctx = { params: Promise<{ orderNumber: string }> };

/** Lets a customer retry payment for an unpaid online order (stock is still held for them). */
export const POST = route<Ctx>(async (_req, { params }) => {
  const user = await requireUser();
  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({ where: { orderNumber }, include: { payments: { orderBy: { createdAt: "desc" } } } });
  if (!order || order.userId !== user.id) throw new HttpError(404, "Order not found.");
  if (order.status !== "PENDING_PAYMENT" || !order.stockReserved) throw new HttpError(400, "This order can no longer be paid. Please place a new order.");
  const payment = order.payments.find((p) => p.razorpayOrderId);
  if (!payment?.razorpayOrderId) throw new HttpError(400, "No payment session found for this order.");
  return json({
    orderNumber,
    razorpay: {
      key: process.env.RAZORPAY_KEY_ID,
      orderId: payment.razorpayOrderId,
      amount: payment.amount,
      currency: payment.currency,
      method: razorpayMethodFor(order.preferredMethod ?? ""),
      prefill: { name: order.customerName, email: order.email, contact: order.phone },
    },
  });
});
