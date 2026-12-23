import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { markPaymentFailed } from "@/lib/orders";

const schema = z.object({
  razorpay_order_id: z.string().min(5).max(60),
  razorpay_payment_id: z.string().max(60).optional().nullable(),
  code: z.string().max(80).optional(),
  description: z.string().max(300).optional(),
});

/** Records a failed attempt reported by Razorpay Checkout. The order stays open so the customer can retry. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = schema.parse(await req.json());
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: body.razorpay_order_id }, include: { order: true } });
  if (!payment || payment.order.userId !== user.id) throw new HttpError(404, "Order not found.");
  await markPaymentFailed(body.razorpay_order_id, body.razorpay_payment_id ?? null, body.code, body.description);
  return json({ ok: true, orderNumber: payment.order.orderNumber });
});
