import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { AdminTitle, Panel, Table } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { adjustStock } from "../../actions";

export const metadata = { title: "Stock" };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; low?: string }> }) {
  await requireAdminPage("STAFF");
  const sp = await searchParams;
  const products = await prisma.product.findMany({
    where: sp.q ? { name: { contains: sp.q, mode: "insensitive" } } : undefined,
    include: { variants: { orderBy: { sortOrder: "asc" } }, category: { select: { name: true } } },
    orderBy: { name: "asc" },
  });
  const rows = products.flatMap((p) =>
    p.variants.length
      ? p.variants.map((v) => ({ key: v.id, productId: p.id, variantId: v.id, name: p.name, option: v.name, sku: v.sku ?? p.sku, stock: v.stock, category: p.category.name, active: p.isActive && v.isActive }))
      : [{ key: p.id, productId: p.id, variantId: null as string | null, name: p.name, option: "—", sku: p.sku, stock: p.stock, category: p.category.name, active: p.isActive }],
  );
  const shown = sp.low ? rows.filter((r) => r.stock <= 5) : rows;
  const logs = await prisma.inventoryLog.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { product: { select: { name: true } }, variant: { select: { name: true } }, admin: { select: { name: true } } } });

  return (
    <div className="space-y-6">
      <AdminTitle title="Stock management" subtitle={`${rows.length} stock lines · ${rows.filter((r) => r.stock === 0).length} sold out`} />
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search product" className="input w-64 py-2" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="low" value="1" defaultChecked={!!sp.low} className="accent-brown" /> Low stock only (≤ 5)</label>
        <button className="btn-outline px-4 py-2">Filter</button>
      </form>
      <Table head={["Product", "Option", "SKU", "Category", "Stock", "Set new stock"]}>
        {shown.map((r) => (
          <tr key={r.key} className={r.stock === 0 ? "bg-red-50/50" : r.stock <= 5 ? "bg-gold/5" : ""}>
            <td className="px-4 py-2"><Link href={`/admin/products/${r.productId}`} className="text-brown hover:underline">{r.name}</Link>{!r.active && <span className="ml-2 text-xs text-charcoal-400">(inactive)</span>}</td>
            <td className="px-4 py-2">{r.option}</td>
            <td className="px-4 py-2 text-charcoal-400">{r.sku}</td>
            <td className="px-4 py-2 text-charcoal-400">{r.category}</td>
            <td className={`px-4 py-2 font-medium ${r.stock === 0 ? "text-red-600" : r.stock <= 5 ? "text-gold-700" : "text-forest"}`}>{r.stock}</td>
            <td className="px-4 py-2">
              <ActionForm action={adjustStock} className="flex items-center gap-2">
                <input type="hidden" name="productId" value={r.productId} />
                {r.variantId && <input type="hidden" name="variantId" value={r.variantId} />}
                <input type="number" name="stock" min={0} defaultValue={r.stock} className="input w-24 py-1.5 text-xs" aria-label="New stock" />
                <select name="reason" className="input w-32 py-1.5 text-xs" aria-label="Reason">
                  <option value="restock">Restock</option>
                  <option value="adjustment">Correction</option>
                  <option value="damaged">Damaged</option>
                </select>
                <Submit variant="outline" className="py-1.5 text-xs">Save</Submit>
              </ActionForm>
            </td>
          </tr>
        ))}
      </Table>
      <Panel title="Recent stock movements">
        <ul className="space-y-1 text-sm">
          {logs.map((l) => (
            <li key={l.id} className="flex flex-wrap gap-3">
              <span className="w-36 text-charcoal-400">{formatDate(l.createdAt, true)}</span>
              <span className={`w-12 ${l.change > 0 ? "text-forest" : "text-red-600"}`}>{l.change > 0 ? `+${l.change}` : l.change}</span>
              <span>{l.product.name}{l.variant ? ` – ${l.variant.name}` : ""}</span>
              <span className="text-charcoal-400">{l.reason}{l.reference ? ` · ${l.reference}` : ""}{l.admin ? ` · ${l.admin.name}` : ""}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
