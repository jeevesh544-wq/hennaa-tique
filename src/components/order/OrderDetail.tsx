import Image from "next/image";
import type { Order, OrderItem, OrderStatusEvent } from "@prisma/client";
import { Badge } from "@/components/ui";
import { formatDate, formatMoney, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { OrderTimeline } from "./OrderTimeline";
import { NailDesignGallery } from "./NailDesignGallery";
import { nailImageUrl } from "@/lib/nail-storage";

export function paymentTone(s: string) {
  return s === "PAID" ? "green" : s === "FAILED" ? "red" : s.startsWith("REFUND") ? "grey" : "rose";
}

/** Order breakdown shared by the confirmation page and My Orders. */
export function OrderDetail({ order }: { order: Order & { items: OrderItem[]; events: OrderStatusEvent[] } }) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone="plum">{ORDER_STATUS_LABEL[order.status]}</Badge>
        <Badge tone={paymentTone(order.paymentStatus) as "green"}>{PAYMENT_STATUS_LABEL[order.paymentStatus]}</Badge>
        <span className="text-sm text-charcoal-400">Placed {formatDate(order.createdAt, true)}</span>
      </div>

      <div className="card p-6">
        <OrderTimeline status={order.status} cod={order.paymentMethod === "COD"} events={order.events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt.toISOString() }))} />
        {order.trackingNumber && (
          <p className="mt-6 rounded-xl bg-blush px-4 py-3 text-sm">
            Shipped with <b>{order.courier}</b> · Tracking no. <b>{order.trackingNumber}</b>
            {order.trackingUrl && (
              <>
                {" "}
                ·{" "}
                <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="text-plum underline decoration-rose underline-offset-4">
                  Track with courier
                </a>
              </>
            )}
          </p>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <div className="card divide-y divide-plum/10">
          {order.items.map((i) => (
            <div key={i.id} className="flex items-center gap-4 p-4">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-blush">{i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}</span>
              <span className="flex-1 text-sm">
                <span className="block font-medium text-plum">{i.name}</span>
                {i.variantName && <span className="text-xs text-charcoal-400">{i.variantName} · </span>}
                <span className="text-xs text-charcoal-400">
                  {formatMoney(i.unitPrice)} × {i.quantity}
                </span>
                {i.customImages.length > 0 && (
                  <span className="mt-2 block space-y-1.5">
                    <Badge tone="rose">Customized nails · {i.customImages.length} photo{i.customImages.length === 1 ? "" : "s"}</Badge>
                    <NailDesignGallery images={i.customImages.map(nailImageUrl)} size={48} />
                    {i.customNote && <span className="block text-xs italic text-charcoal-400">“{i.customNote}”</span>}
                  </span>
                )}
              </span>
              <span className="text-sm font-medium">{formatMoney(i.lineTotal)}</span>
            </div>
          ))}
        </div>
        <div className="space-y-6">
          <div className="card space-y-2 p-6 text-sm">
            <Row l="Subtotal" v={formatMoney(order.subtotal)} />
            {order.discount > 0 && <Row l={`Coupon ${order.couponCode ?? ""}`} v={`− ${formatMoney(order.discount)}`} />}
            <Row l="Delivery" v={order.shippingFee ? formatMoney(order.shippingFee) : "FREE"} />
            {order.codFee > 0 && <Row l="COD fee" v={formatMoney(order.codFee)} />}
            <div className="flex justify-between border-t border-plum/10 pt-2 font-display text-lg text-plum">
              <span>Total</span>
              <span>{formatMoney(order.total)}</span>
            </div>
            <p className="pt-1 text-xs text-charcoal-400">{order.paymentMethod === "COD" ? (order.paymentStatus === "PAID" ? "Paid in cash on delivery" : "Pay in cash when your order arrives") : "Online payment via Razorpay"}</p>
          </div>
          <div className="card p-6 text-sm">
            <p className="label">Delivering to</p>
            <p className="font-medium text-plum">{order.customerName}</p>
            <p className="text-charcoal-400">
              {order.shipLine1}
              {order.shipLine2 ? `, ${order.shipLine2}` : ""}
              <br />
              {order.shipCity}, {order.shipState} {order.shipPostalCode}
              <br />
              {order.shipCountry} · {order.phone}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-charcoal-400">{l}</span>
      <span>{v}</span>
    </div>
  );
}
