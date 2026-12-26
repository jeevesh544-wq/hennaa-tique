import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { hasRole, requireAdminPage } from "@/lib/auth";
import { formatDate, formatMoney, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, TRACKING_STEPS } from "@/lib/format";
import { AdminTitle, Panel } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { adminCancelOrder, adminRefund, saveOrderNotes, setOrderStatus } from "../../../actions";
import { Badge } from "@/components/ui";
import { NailDesignGallery } from "@/components/order/NailDesignGallery";
import { nailImageUrl } from "@/lib/nail-storage";
import { Sparkles } from "lucide-react";

export const metadata = { title: "Order" };

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminPage("STAFF");
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
      refunds: { orderBy: { createdAt: "desc" } },
      user: { select: { id: true, name: true, email: true, phone: true, createdAt: true, _count: { select: { orders: true } } } },
    },
  });
  if (!order) notFound();

  const closed = ["CANCELLED", "REFUNDED"].includes(order.status);
  const canUpdate = !closed && order.status !== "PENDING_PAYMENT" && (order.paymentMethod === "COD" || order.paymentStatus === "PAID");
  const refunded = order.refunds.filter((r) => r.status !== "failed").reduce((s, r) => s + r.amount, 0);
  const isManager = hasRole(admin, "MANAGER");
  const customized = order.items.filter((i) => i.customImages.length > 0);

  return (
    <div className="space-y-6">
      <AdminTitle
        title={`Order ${order.orderNumber}`}
        subtitle={`Placed ${formatDate(order.createdAt, true)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Badge tone="plum">{ORDER_STATUS_LABEL[order.status]}</Badge>
            <Badge tone={order.paymentStatus === "PAID" ? "green" : order.paymentStatus === "FAILED" ? "red" : "rose"}>{PAYMENT_STATUS_LABEL[order.paymentStatus]}</Badge>
            <Link href="/admin/orders" className="btn-ghost py-1">← Orders</Link>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Panel title="Items">
            <div className="divide-y divide-plum/10">
              {order.items.map((i) => (
                <div key={i.id} className="flex items-center gap-4 py-3 text-sm">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-blush">{i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}</span>
                  <span className="flex-1">
                    {i.productId ? <Link href={`/admin/products/${i.productId}`} className="font-medium text-plum hover:underline">{i.name}</Link> : <span className="font-medium">{i.name}</span>}
                    {i.variantName && <span className="block text-xs text-charcoal-400">{i.variantName}</span>}
                    {i.customImages.length > 0 && (
                      <a href={`#design-${i.id}`} className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose/15 px-2 py-0.5 text-[11px] font-medium text-rose-700 hover:bg-rose/25">
                        <Sparkles size={11} /> Customized · {i.customImages.length} photo{i.customImages.length === 1 ? "" : "s"}
                      </a>
                    )}
                  </span>
                  <span className="text-charcoal-400">{formatMoney(i.unitPrice)} × {i.quantity}</span>
                  <span className="w-24 text-right font-medium">{formatMoney(i.lineTotal)}</span>
                </div>
              ))}
            </div>
            <dl className="ml-auto mt-4 max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-charcoal-400">Subtotal</dt><dd>{formatMoney(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between"><dt className="text-charcoal-400">Coupon {order.couponCode}</dt><dd>− {formatMoney(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-charcoal-400">Shipping</dt><dd>{formatMoney(order.shippingFee)}</dd></div>
              {order.codFee > 0 && <div className="flex justify-between"><dt className="text-charcoal-400">COD fee</dt><dd>{formatMoney(order.codFee)}</dd></div>}
              <div className="flex justify-between border-t border-plum/10 pt-1 font-display text-lg text-plum"><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
              {refunded > 0 && <div className="flex justify-between text-red-600"><dt>Refunded</dt><dd>− {formatMoney(refunded)}</dd></div>}
            </dl>
          </Panel>

          {customized.length > 0 && (
            <Panel title="Customer Nail Customization">
              <p className="-mt-1 mb-4 text-xs text-charcoal-400">Reference photos the customer sent for these items. Click a photo to enlarge it.</p>
              <div className="space-y-4">
                {customized.map((i) => (
                  <article key={i.id} id={`design-${i.id}`} className="scroll-mt-24 rounded-xl border border-rose/25 bg-blush/40 p-4">
                    <div className="flex items-center gap-3">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white">{i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}</span>
                      <div className="min-w-0 flex-1">
                        {i.productId ? (
                          <Link href={`/admin/products/${i.productId}`} className="font-medium text-plum hover:underline">{i.name}</Link>
                        ) : (
                          <span className="font-medium text-plum">{i.name}</span>
                        )}
                        <span className="block text-xs text-charcoal-400">
                          {[i.variantName, `Qty ${i.quantity}`, `${i.customImages.length} reference photo${i.customImages.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3">
                      <NailDesignGallery images={i.customImages.map(nailImageUrl)} label={`${i.name} design photo`} size={88} downloadable />
                    </div>
                    {i.customNote ? (
                      <p className="mt-3 rounded-lg bg-white px-3 py-2 text-sm"><span className="text-xs font-medium uppercase tracking-wider text-charcoal-400">Customer note</span><br />{i.customNote}</p>
                    ) : (
                      <p className="mt-3 text-xs text-charcoal-400">No note from the customer.</p>
                    )}
                  </article>
                ))}
              </div>
            </Panel>
          )}

          <Panel title="Update status & tracking">
            {canUpdate ? (
              <ActionForm key={`${order.status}-${order.trackingNumber ?? ""}`} action={setOrderStatus} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={order.id} />
                <div>
                  <label className="label">New status</label>
                  <select name="status" defaultValue={order.status} className="input py-2">
                    {TRACKING_STEPS.map((s) => (
                      <option key={s} value={s} disabled={TRACKING_STEPS.indexOf(s) < TRACKING_STEPS.indexOf(order.status as (typeof TRACKING_STEPS)[number])}>
                        {ORDER_STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Courier</label>
                  <input name="courier" defaultValue={order.courier ?? ""} className="input py-2" placeholder="Delhivery, Blue Dart, DHL…" />
                </div>
                <div>
                  <label className="label">Tracking number</label>
                  <input name="trackingNumber" defaultValue={order.trackingNumber ?? ""} className="input py-2" />
                </div>
                <div>
                  <label className="label">Tracking URL</label>
                  <input name="trackingUrl" defaultValue={order.trackingUrl ?? ""} className="input py-2" placeholder="https://…" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Note to customer (optional)</label>
                  <input name="note" className="input py-2" placeholder="e.g. Packed with care — arriving Friday" />
                </div>
                <div className="sm:col-span-2"><Submit>Update order & notify customer</Submit></div>
              </ActionForm>
            ) : (
              <p className="text-sm text-charcoal-400">
                {order.status === "PENDING_PAYMENT" ? "Waiting for the customer to complete payment. Unpaid orders are cancelled automatically after 45 minutes." : "This order is closed."}
              </p>
            )}
          </Panel>

          <Panel title="Timeline">
            <ol className="space-y-3 border-l-2 border-rose/40 pl-5 text-sm">
              {order.events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-rose" />
                  <span className="font-medium text-plum">{ORDER_STATUS_LABEL[e.status]}</span> <span className="text-charcoal-400">· {formatDate(e.createdAt, true)}</span>
                  {e.note && <p className="text-charcoal-400">{e.note}</p>}
                </li>
              ))}
              {order.events.length === 0 && <li className="text-charcoal-400">No events yet.</li>}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <p className="font-medium text-plum">{order.customerName}</p>
            <p className="text-sm"><a href={`mailto:${order.email}`} className="hover:underline">{order.email}</a></p>
            <p className="text-sm"><a href={`tel:${order.phone}`} className="hover:underline">{order.phone}</a></p>
            {order.user && <p className="mt-2 text-xs text-charcoal-400">Customer since {formatDate(order.user.createdAt)} · {order.user._count.orders} orders</p>}
            <p className="label mt-4">Ship to</p>
            <p className="text-sm text-charcoal-400">
              {order.shipLine1}{order.shipLine2 ? `, ${order.shipLine2}` : ""}<br />
              {order.shipCity}, {order.shipState} {order.shipPostalCode}<br />
              {order.shipCountry}
            </p>
            {order.notes && <p className="mt-3 rounded-lg bg-blush px-3 py-2 text-sm"><b>Customer note:</b> {order.notes}</p>}
          </Panel>

          <Panel title="Payment">
            <p className="text-sm">Method: <b>{order.paymentMethod === "COD" ? "Cash on Delivery" : `Razorpay (${order.preferredMethod?.replace("_", " ") ?? "online"})`}</b></p>
            {order.payments.map((p) => (
              <div key={p.id} className="mt-3 rounded-lg bg-blush/60 p-3 text-xs">
                <p>Status: <b>{PAYMENT_STATUS_LABEL[p.status]}</b> · {formatMoney(p.amount)}</p>
                {p.method && <p>Paid via: {p.method.toUpperCase()}</p>}
                <p className="break-all text-charcoal-400">Razorpay order: {p.razorpayOrderId}</p>
                {p.razorpayPaymentId && <p className="break-all text-charcoal-400">Payment ID: {p.razorpayPaymentId}</p>}
                {p.errorDescription && <p className="text-red-600">Error: {p.errorDescription}</p>}
              </div>
            ))}
            {order.refunds.length > 0 && (
              <div className="mt-3 space-y-1 text-xs">
                <p className="label">Refunds</p>
                {order.refunds.map((r) => (
                  <p key={r.id}>{formatMoney(r.amount)} · {r.status} · {formatDate(r.createdAt)}{r.razorpayRefundId ? ` · ${r.razorpayRefundId}` : ""}</p>
                ))}
              </div>
            )}
          </Panel>

          {isManager && !closed && (
            <Panel title="Cancel order">
              <ActionForm action={adminCancelOrder} className="space-y-3" confirm="Cancel this order? Stock will be restored and the customer notified.">
                <input type="hidden" name="id" value={order.id} />
                <input name="reason" className="input py-2" placeholder="Reason (shown to customer)" />
                {order.paymentStatus === "PAID" && (
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="refund" defaultChecked className="accent-plum" /> Refund full amount via Razorpay</label>
                )}
                <Submit variant="danger">Cancel order</Submit>
              </ActionForm>
            </Panel>
          )}

          {isManager && (order.paymentStatus === "PAID" || order.paymentStatus === "PARTIALLY_REFUNDED" || (order.paymentMethod === "COD" && order.status === "DELIVERED")) && refunded < order.total && (
            <Panel title="Refund">
              <ActionForm action={adminRefund} className="space-y-3" confirm="Issue this refund? This cannot be undone.">
                <input type="hidden" name="id" value={order.id} />
                <div>
                  <label className="label">Amount (₹)</label>
                  <input name="amount" type="number" step="0.01" min="1" max={(order.total - refunded) / 100} defaultValue={(order.total - refunded) / 100} className="input py-2" />
                </div>
                <input name="reason" className="input py-2" placeholder="Reason" />
                <p className="text-xs text-charcoal-400">{order.paymentMethod === "COD" ? "COD refunds are recorded here; pay the customer by UPI/bank transfer." : "Refunded to the customer's original payment method via Razorpay."}</p>
                <Submit variant="outline">Issue refund</Submit>
              </ActionForm>
            </Panel>
          )}

          <Panel title="Order notes">
            <ActionForm action={saveOrderNotes} className="space-y-2">
              <input type="hidden" name="id" value={order.id} />
              <textarea name="notes" defaultValue={order.notes ?? ""} className="input min-h-24 text-sm" />
              <Submit variant="outline">Save notes</Submit>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </div>
  );
}
