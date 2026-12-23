import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { formatDate, formatMoney, ORDER_STATUS_LABEL } from "@/lib/format";
import { PasswordForm, ProfileForm } from "@/components/account/AccountForms";
import { Badge } from "@/components/ui";

export const metadata = { title: "My Account" };

export default async function AccountPage() {
  const user = await requireUserPage("/account");
  const [orders, orderCount, wishCount, addrCount] = await Promise.all([
    prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3 }),
    prisma.order.count({ where: { userId: user.id } }),
    prisma.wishlistItem.count({ where: { userId: user.id } }),
    prisma.address.count({ where: { userId: user.id } }),
  ]);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Orders", orderCount, "/account/orders"],
          ["Wishlist", wishCount, "/wishlist"],
          ["Saved addresses", addrCount, "/account/addresses"],
        ].map(([l, n, h]) => (
          <Link key={l as string} href={h as string} className="card p-6 transition hover:-translate-y-1 hover:shadow-luxe">
            <p className="font-display text-4xl text-brown">{n as number}</p>
            <p className="text-xs uppercase tracking-widest text-charcoal-400">{l as string}</p>
          </Link>
        ))}
      </div>

      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl">Recent orders</h2>
          <Link href="/account/orders" className="text-sm text-brown underline decoration-gold underline-offset-4">
            View all
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-charcoal-400">
            No orders yet. <Link href="/shop" className="text-brown underline">Start shopping</Link>
          </p>
        ) : (
          <ul className="divide-y divide-brown/10">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/account/orders/${o.orderNumber}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:text-brown">
                  <span className="font-medium">{o.orderNumber}</span>
                  <span className="text-charcoal-400">{formatDate(o.createdAt)}</span>
                  <Badge tone="brown">{ORDER_STATUS_LABEL[o.status]}</Badge>
                  <span className="font-medium">{formatMoney(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-6">
        <h2 className="mb-4 text-2xl">Profile</h2>
        <ProfileForm initial={{ name: user.name, phone: user.phone, email: user.email }} />
      </section>
      <section className="card p-6">
        <h2 className="mb-4 text-2xl">Password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
