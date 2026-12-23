import Link from "next/link";
import type { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatDate, formatMoney, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/format";
import { AdminTitle, Pager, Table } from "@/components/admin/ui";
import { Badge } from "@/components/ui";

export const metadata = { title: "Orders" };
const PER = 25;
const STATUSES = Object.keys(ORDER_STATUS_LABEL) as OrderStatus[];

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; payment?: string; page?: string }> }) {
  await requireAdminPage("STAFF");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const and: Prisma.OrderWhereInput[] = [];
  if (sp.q) {
    and.push({
      OR: [
        { orderNumber: { contains: sp.q.toUpperCase() } },
        { email: { contains: sp.q, mode: "insensitive" } },
        { customerName: { contains: sp.q, mode: "insensitive" } },
        { phone: { contains: sp.q } },
      ],
    });
  }
  if (sp.status === "open") and.push({ status: { in: ["PLACED", "PAYMENT_CONFIRMED", "PROCESSING"] } });
  else if (sp.status && STATUSES.includes(sp.status as OrderStatus)) and.push({ status: sp.status as OrderStatus });
  else if (!sp.status) and.push({ status: { not: "PENDING_PAYMENT" } }); // hide abandoned checkouts by default
  if (sp.payment && sp.payment in PAYMENT_STATUS_LABEL) and.push({ paymentStatus: sp.payment as PaymentStatus });
  const where: Prisma.OrderWhereInput = { AND: and };

  const [total, orders, counts] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { _count: { select: { items: true } } } }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countOf = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const base = `/admin/orders?${new URLSearchParams(Object.entries({ q: sp.q ?? "", status: sp.status ?? "", payment: sp.payment ?? "" }).filter(([, v]) => v)).toString()}`;

  const tabs = [
    ["", "All"],
    ["open", "To fulfil"],
    ["PROCESSING", "Processing"],
    ["SHIPPED", "Shipped"],
    ["DELIVERED", "Delivered"],
    ["CANCELLED", "Cancelled"],
    ["PENDING_PAYMENT", "Unpaid"],
  ];

  return (
    <div>
      <AdminTitle title="Orders" subtitle={`${total} orders`} />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <Link key={k} href={k ? `/admin/orders?status=${k}` : "/admin/orders"} className={`rounded-full px-4 py-1.5 text-xs ${(sp.status ?? "") === k ? "bg-brown text-ivory" : "bg-white text-brown ring-1 ring-brown/15"}`}>
            {l}
            {k && k !== "open" ? ` (${countOf(k)})` : ""}
          </Link>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q} placeholder="Order no., name, email or phone" className="input w-72 py-2" />
        <select name="payment" defaultValue={sp.payment ?? ""} className="input w-48 py-2">
          <option value="">Any payment</option>
          {Object.entries(PAYMENT_STATUS_LABEL).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
        <button className="btn-outline px-4 py-2">Search</button>
      </form>
      <Table head={["Order", "Date", "Customer", "Items", "Total", "Payment", "Status"]}>
        {orders.map((o) => (
          <tr key={o.id} className="hover:bg-cream/40">
            <td className="px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium text-brown hover:underline">{o.orderNumber}</Link></td>
            <td className="px-4 py-3 text-charcoal-400">{formatDate(o.createdAt, true)}</td>
            <td className="px-4 py-3">{o.customerName}<p className="text-xs text-charcoal-400">{o.email}</p></td>
            <td className="px-4 py-3">{o._count.items}</td>
            <td className="px-4 py-3 font-medium">{formatMoney(o.total)}</td>
            <td className="px-4 py-3">
              <Badge tone={o.paymentStatus === "PAID" ? "green" : o.paymentStatus === "FAILED" ? "red" : "gold"}>{PAYMENT_STATUS_LABEL[o.paymentStatus]}</Badge>
              <p className="mt-1 text-[11px] text-charcoal-400">{o.paymentMethod === "COD" ? "COD" : o.preferredMethod?.replace("_", " ")}</p>
            </td>
            <td className="px-4 py-3"><Badge tone={o.status === "CANCELLED" ? "red" : o.status === "DELIVERED" ? "green" : "brown"}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
          </tr>
        ))}
        {orders.length === 0 && (
          <tr><td colSpan={7} className="px-4 py-10 text-center text-charcoal-400">No orders found.</td></tr>
        )}
      </Table>
      <Pager page={page} pages={Math.ceil(total / PER)} base={base} />
    </div>
  );
}
