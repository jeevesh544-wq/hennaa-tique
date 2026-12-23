import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { formatDate, formatMoney, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { Badge, EmptyState } from "@/components/ui";
import { paymentTone } from "@/components/order/OrderDetail";

export const metadata = { title: "My Orders" };

export default async function OrdersPage() {
  const user = await requireUserPage("/account/orders");
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { items: { take: 4 } },
    take: 100,
  });

  if (!orders.length) {
    return <EmptyState title="No orders yet" text="When you place an order it will appear here." action={<Link href="/shop" className="btn-primary">Shop now</Link>} />;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-3xl">My Orders</h2>
      {orders.map((o) => (
        <Link key={o.id} href={`/account/orders/${o.orderNumber}`} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-luxe">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium text-brown">{o.orderNumber}</p>
              <p className="text-xs text-charcoal-400">Placed {formatDate(o.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="brown">{ORDER_STATUS_LABEL[o.status]}</Badge>
              <Badge tone={paymentTone(o.paymentStatus) as "green"}>{PAYMENT_STATUS_LABEL[o.paymentStatus]}</Badge>
            </div>
            <p className="font-display text-xl text-brown">{formatMoney(o.total)}</p>
          </div>
          <div className="mt-4 flex gap-2">
            {o.items.map((i) => (
              <span key={i.id} className="relative h-14 w-14 overflow-hidden rounded-xl bg-cream" title={i.name}>
                {i.image && <Image src={i.image} alt={i.name} fill sizes="56px" className="object-cover" />}
              </span>
            ))}
          </div>
        </Link>
      ))}
    </div>
  );
}
