import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { expireStaleOrders } from "@/lib/orders";
import { monthlyRevenue, SALE_WHERE } from "@/lib/reports";
import { formatDate, formatMoney, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { razorpayConfigured } from "@/lib/razorpay";
import { AdminTitle, Panel, Stat, Table } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/Charts";
import { Badge } from "@/components/ui";

export const metadata = { title: "Dashboard" };
const LOW = 5;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireAdminPage();
  const { denied } = await searchParams;
  // Housekeeping: release stock from abandoned online payments.
  await expireStaleOrders().catch((e) => console.error("[expire]", e));

  const [revenueAgg, totalOrders, products, customers, pending, completed, lowProducts, lowVariants, recent, chart, unread] = await Promise.all([
    prisma.order.aggregate({ where: SALE_WHERE, _sum: { total: true } }),
    prisma.order.count({ where: { status: { not: "PENDING_PAYMENT" } } }),
    prisma.product.count(),
    prisma.user.count(),
    prisma.order.count({ where: { status: { in: ["PLACED", "PAYMENT_CONFIRMED", "PROCESSING"] } } }),
    prisma.order.count({ where: { status: "DELIVERED" } }),
    prisma.product.findMany({ where: { variants: { none: {} }, stock: { lte: LOW } }, select: { id: true, name: true, stock: true }, take: 10, orderBy: { stock: "asc" } }),
    prisma.productVariant.findMany({ where: { stock: { lte: LOW }, isActive: true }, select: { id: true, name: true, stock: true, product: { select: { id: true, name: true } } }, take: 10, orderBy: { stock: "asc" } }),
    prisma.order.findMany({ where: { status: { not: "PENDING_PAYMENT" } }, orderBy: { createdAt: "desc" }, take: 8 }),
    monthlyRevenue(12),
    prisma.contactMessage.count({ where: { isRead: false } }),
  ]);
  const low = [
    ...lowProducts.map((p) => ({ id: p.id, name: p.name, stock: p.stock })),
    ...lowVariants.map((v) => ({ id: v.product.id, name: `${v.product.name} – ${v.name}`, stock: v.stock })),
  ].sort((a, b) => a.stock - b.stock);
  const thisMonth = chart[chart.length - 1];

  return (
    <div className="space-y-6">
      <AdminTitle title={`Welcome, ${admin.name.split(" ")[0]}`} subtitle={formatDate(new Date())} />
      {denied && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Your role does not have access to that page.</p>}
      {!razorpayConfigured() && (
        <p className="rounded-xl bg-gold/15 px-4 py-3 text-sm text-gold-700">
          Razorpay keys are not set, so customers can only use Cash on Delivery. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (see SETUP.md).
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total revenue" value={formatMoney(revenueAgg._sum.total ?? 0)} hint={`${formatMoney(thisMonth?.revenue ?? 0)} this month`} tone="green" />
        <Stat label="Total orders" value={totalOrders} hint={`${thisMonth?.orders ?? 0} this month`} href="/admin/orders" />
        <Stat label="Total products" value={products} href="/admin/products" />
        <Stat label="Total customers" value={customers} href="/admin/customers" />
        <Stat label="Pending orders" value={pending} tone="gold" href="/admin/orders?status=open" hint="Placed, paid or processing" />
        <Stat label="Completed orders" value={completed} tone="green" href="/admin/orders?status=DELIVERED" />
        <Stat label="Low stock items" value={low.length} tone={low.length ? "red" : "green"} href="/admin/inventory?low=1" hint={`${LOW} or fewer left`} />
        <Stat label="Unread messages" value={unread} href="/admin/messages" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title="Monthly revenue" action={<Link href="/admin/reports" className="text-sm text-brown underline decoration-gold underline-offset-4">Sales analytics →</Link>}>
          <RevenueChart data={chart} />
        </Panel>
        <Panel title="Low stock" action={<Link href="/admin/inventory" className="text-sm text-brown underline decoration-gold underline-offset-4">Manage →</Link>}>
          {low.length === 0 ? (
            <p className="text-sm text-charcoal-400">Everything is well stocked.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {low.slice(0, 10).map((l, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <Link href={`/admin/products/${l.id}`} className="truncate hover:text-brown">{l.name}</Link>
                  <Badge tone={l.stock === 0 ? "red" : "gold"}>{l.stock === 0 ? "Sold out" : `${l.stock} left`}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Recent orders" action={<Link href="/admin/orders" className="text-sm text-brown underline decoration-gold underline-offset-4">All orders →</Link>}>
        <Table head={["Order", "Customer", "Date", "Status", "Payment", "Total"]}>
          {recent.map((o) => (
            <tr key={o.id} className="hover:bg-cream/40">
              <td className="px-4 py-3 font-medium"><Link href={`/admin/orders/${o.id}`} className="text-brown hover:underline">{o.orderNumber}</Link></td>
              <td className="px-4 py-3">{o.customerName}</td>
              <td className="px-4 py-3 text-charcoal-400">{formatDate(o.createdAt, true)}</td>
              <td className="px-4 py-3"><Badge tone="brown">{ORDER_STATUS_LABEL[o.status]}</Badge></td>
              <td className="px-4 py-3"><Badge tone={o.paymentStatus === "PAID" ? "green" : o.paymentStatus === "FAILED" ? "red" : "gold"}>{PAYMENT_STATUS_LABEL[o.paymentStatus]}</Badge></td>
              <td className="px-4 py-3 font-medium">{formatMoney(o.total)}</td>
            </tr>
          ))}
          {recent.length === 0 && (
            <tr><td colSpan={6} className="px-4 py-8 text-center text-charcoal-400">No orders yet.</td></tr>
          )}
        </Table>
      </Panel>
    </div>
  );
}
