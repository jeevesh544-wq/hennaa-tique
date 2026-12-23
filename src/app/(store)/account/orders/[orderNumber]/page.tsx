import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { canCustomerCancel } from "@/lib/orders";
import { OrderDetail } from "@/components/order/OrderDetail";
import { CancelOrderButton, RetryPaymentButton } from "@/components/order/OrderActions";

export const metadata = { title: "Order details" };

export default async function OrderPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const user = await requireUserPage(`/account/orders/${orderNumber}`);
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, events: { orderBy: { createdAt: "asc" } }, refunds: true },
  });
  if (!order || order.userId !== user.id) notFound();

  return (
    <div className="space-y-6">
      <Link href="/account/orders" className="btn-ghost -ml-3">
        <ArrowLeft size={16} /> All orders
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl">Order {order.orderNumber}</h2>
        <div className="flex flex-wrap gap-3">
          {order.status === "PENDING_PAYMENT" && order.stockReserved && <RetryPaymentButton orderNumber={order.orderNumber} />}
          {canCustomerCancel(order.status) && <CancelOrderButton orderNumber={order.orderNumber} />}
        </div>
      </div>
      {order.refunds.length > 0 && (
        <p className="rounded-xl bg-blush px-4 py-3 text-sm">
          Refund{order.refunds.length > 1 ? "s" : ""}: {order.refunds.map((r) => `₹${(r.amount / 100).toFixed(2)} (${r.status})`).join(", ")}. Online refunds reach your account in 5–7 business days.
        </p>
      )}
      <OrderDetail order={order} />
    </div>
  );
}
