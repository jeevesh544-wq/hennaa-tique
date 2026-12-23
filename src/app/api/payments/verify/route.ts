import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { markOrderPaid } from "@/lib/orders";
import { getRazorpay, verifyCheckoutSignature } from "@/lib/razorpay";

const schema = z.object({
  razorpay_order_id: z.string().min(5).max(60),
  razorpay_payment_id: z.string().min(5).max(60),
  razorpay_signature: z.string().min(20).max(200),
});

/** Called by the browser after Razorpay Checkout reports success. We verify, then confirm with Razorpay's API. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = schema.parse(await req.json());

  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: body.razorpay_order_id }, include: { order: true } });
  if (!payment || payment.order.userId !== user.id) throw new HttpError(404, "Order not found.");

  if (!verifyCheckoutSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    throw new HttpError(400, "Payment signature could not be verified. If money was deducted, it will be refunded automatically.");
  }

  const rzp = getRazorpay();
  let p = await rzp.payments.fetch(body.razorpay_payment_id);
  if (p.order_id !== body.razorpay_order_id) throw new HttpError(400, "Payment does not belong to this order.");
  if (p.status === "authorized") {
    // Capture if the account is not set to auto-capture.
    p = await rzp.payments.capture(body.razorpay_payment_id, Number(p.amount), String(p.currency));
  }
  if (p.status !== "captured") throw new HttpError(402, `Payment is ${p.status}. Please try again.`);

  const { order } = await markOrderPaid({
    razorpayOrderId: body.razorpay_order_id,
    razorpayPaymentId: body.razorpay_payment_id,
    method: p.method,
    amount: Number(p.amount),
  });
  return json({ ok: true, orderNumber: order.orderNumber });
});
