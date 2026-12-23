import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { SALE_WHERE } from "@/lib/reports";
import { AdminTitle, Pager, Table } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { toggleCustomerBlock } from "../../actions";
import { Badge } from "@/components/ui";

export const metadata = { title: "Customers" };
const PER = 30;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdminPage("MANAGER");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = sp.q ? { OR: [{ name: { contains: sp.q, mode: "insensitive" as const } }, { email: { contains: sp.q, mode: "insensitive" as const } }, { phone: { contains: sp.q } }] } : {};
  const [total, users, subscribers] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { _count: { select: { orders: true } } } }),
    prisma.newsletterSubscriber.count(),
  ]);
  const spent = await prisma.order.groupBy({ by: ["userId"], where: { ...SALE_WHERE, userId: { in: users.map((u) => u.id) } }, _sum: { total: true } });
  const spentBy = new Map(spent.map((s) => [s.userId, s._sum.total ?? 0]));

  return (
    <div>
      <AdminTitle title="Customers" subtitle={`${total} registered customers · ${subscribers} newsletter subscribers`} />
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Name, email or phone" className="input w-72 py-2" />
        <button className="btn-outline px-4 py-2">Search</button>
      </form>
      <Table head={["Customer", "Phone", "Joined", "Orders", "Total spent", "Status", ""]}>
        {users.map((u) => (
          <tr key={u.id} className="hover:bg-cream/40">
            <td className="px-4 py-3">
              <p className="font-medium text-brown">{u.name}</p>
              <p className="text-xs text-charcoal-400">{u.email}</p>
            </td>
            <td className="px-4 py-3 text-charcoal-400">{u.phone ?? "—"}</td>
            <td className="px-4 py-3 text-charcoal-400">{formatDate(u.createdAt)}</td>
            <td className="px-4 py-3"><Link href={`/admin/orders?q=${encodeURIComponent(u.email)}`} className="text-brown hover:underline">{u._count.orders}</Link></td>
            <td className="px-4 py-3 font-medium">{formatMoney(spentBy.get(u.id) ?? 0)}</td>
            <td className="px-4 py-3"><Badge tone={u.isBlocked ? "red" : "green"}>{u.isBlocked ? "Blocked" : "Active"}</Badge></td>
            <td className="px-4 py-3">
              <ActionForm action={toggleCustomerBlock} confirm={u.isBlocked ? "Unblock this customer?" : "Block this customer? They will be signed out and unable to log in."}>
                <input type="hidden" name="id" value={u.id} />
                <Submit variant="ghost" className="text-xs">{u.isBlocked ? "Unblock" : "Block"}</Submit>
              </ActionForm>
            </td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(total / PER)} base={`/admin/customers${sp.q ? `?q=${encodeURIComponent(sp.q)}` : ""}`} />
    </div>
  );
}
