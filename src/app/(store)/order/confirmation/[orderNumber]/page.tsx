import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { OrderDetail } from "@/components/order/OrderDetail";
import { AutoRefresh, RetryPaymentButton } from "@/components/order/OrderActions";
import { Reveal } from "@/components/motion";

export const metadata = { title: "Order Confirmation", robots: { index: false } };

export default async function ConfirmationPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const user = await requireUserPage(`/order/confirmation/${orderNumber}`);
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, events: { orderBy: { createdAt: "asc" } }, payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order || order.userId !== user.id) notFound();

  const success = order.paymentStatus === "PAID" || order.paymentMethod === "COD";
  const pending = order.status === "PENDING_PAYMENT";
  const lastError = order.payments[0]?.errorDescription;

  return (
    <div className="container-lux max-w-5xl py-14">
      <Reveal className="mb-10 text-center">
        {order.status === "CANCELLED" ? (
          <>
            <XCircle className="mx-auto text-red-500" size={64} />
            <h1 className="mt-4 text-4xl">Order cancelled</h1>
            <p className="mt-2 text-charcoal-400">Order {order.orderNumber} was cancelled. No payment was taken, or any payment has been refunded.</p>
          </>
        ) : success && !pending ? (
          <>
            <CheckCircle2 className="mx-auto text-forest" size={72} />
            <h1 className="mt-4 text-4xl md:text-5xl">Thank you, {order.customerName.split(" ")[0]}!</h1>
            <p className="mt-3 text-charcoal-400">
              Your order <b className="text-brown">{order.orderNumber}</b> is confirmed. A confirmation has been sent to {order.email}.
            </p>
          </>
        ) : (
          <>
            {order.paymentStatus === "FAILED" ? <XCircle className="mx-auto text-red-500" size={64} /> : <Clock className="mx-auto text-gold-700" size={64} />}
            <h1 className="mt-4 text-4xl">{order.paymentStatus === "FAILED" ? "Payment failed" : "Payment pending"}</h1>
            <p className="mx-auto mt-3 max-w-lg text-charcoal-400">
              {order.paymentStatus === "FAILED"
                ? `Your payment for order ${order.orderNumber} did not go through${lastError ? ` (${lastError})` : ""}. No money was taken — if any amount was debited it is refunded automatically by your bank.`
                : `We haven't received payment for order ${order.orderNumber} yet. If you've just paid, this page will update in a moment.`}{" "}
              Your items are held for 45 minutes.
            </p>
            {order.paymentStatus === "PENDING" && <AutoRefresh />}
            <div className="mt-6 flex justify-center">
              <RetryPaymentButton orderNumber={order.orderNumber} />
            </div>
          </>
        )}
      </Reveal>
      <OrderDetail order={order} />
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/account/orders" className="btn-outline">
          View my orders
        </Link>
        <Link href="/shop" className="btn-primary">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
