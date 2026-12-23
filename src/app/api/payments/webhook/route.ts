import { prisma } from "@/lib/db";
import { markOrderPaid, markPaymentFailed } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

type RzpPayment = { id: string; order_id: string; amount: number; method?: string; status: string; error_code?: string; error_description?: string };
type RzpRefund = { id: string; payment_id: string; amount: number; status: string };

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks):
 *   URL:    https://hennaatique.com/api/payments/webhook
 *   Events: payment.captured, payment.failed, order.paid, refund.processed, refund.failed
 * The source of truth for payments — it works even if the customer closes the browser mid-payment.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return new Response("invalid signature", { status: 401 });
  }
  let event: { event: string; payload: { payment?: { entity: RzpPayment }; refund?: { entity: RzpRefund } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }

  try {
    const pay = event.payload.payment?.entity;
    switch (event.event) {
      case "payment.captured":
      case "order.paid":
        if (pay?.order_id && pay.status === "captured") {
          await markOrderPaid({ razorpayOrderId: pay.order_id, razorpayPaymentId: pay.id, method: pay.method, amount: Number(pay.amount) });
        }
        break;
      case "payment.failed":
        if (pay?.order_id) await markPaymentFailed(pay.order_id, pay.id, pay.error_code, pay.error_description);
        break;
      case "refund.processed":
      case "refund.failed": {
        const ref = event.payload.refund?.entity;
        if (ref) {
          const status = event.event === "refund.processed" ? "processed" : "failed";
          const row = await prisma.refund.findUnique({ where: { razorpayRefundId: ref.id } });
          if (row) {
            await prisma.refund.update({ where: { id: row.id }, data: { status } });
            if (status === "processed") {
              await prisma.order.updateMany({ where: { id: row.orderId, paymentStatus: "REFUND_PENDING" }, data: { paymentStatus: "REFUNDED" } });
            }
          }
        }
        break;
      }
    }
  } catch (e) {
    // Return 500 so Razorpay retries later.
    console.error("[webhook]", event.event, e);
    return new Response("error", { status: 500 });
  }
  return new Response("ok");
}
