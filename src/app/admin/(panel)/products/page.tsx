import Link from "next/link";
import Image from "next/image";
import type { Prisma } from "@prisma/client";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { totalStock } from "@/lib/catalog";
import { categoryOptions } from "@/lib/admin-data";
import { AdminTitle, Pager, Table } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/kit";
import { toggleProductFlag } from "../../actions";
import { Badge } from "@/components/ui";

export const metadata = { title: "Products" };
const PER = 20;

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; page?: string }> }) {
  await requireAdminPage("MANAGER");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const and: Prisma.ProductWhereInput[] = [];
  if (sp.q) and.push({ OR: [{ name: { contains: sp.q, mode: "insensitive" } }, { sku: { contains: sp.q, mode: "insensitive" } }] });
  if (sp.category) and.push({ OR: [{ categoryId: sp.category }, { category: { parentId: sp.category } }] });
  if (sp.status === "active") and.push({ isActive: true });
  if (sp.status === "inactive") and.push({ isActive: false });
  const where: Prisma.ProductWhereInput = { AND: and };
  const [total, products, cats] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { images: { take: 1, orderBy: { sortOrder: "asc" } }, variants: true, category: true },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PER,
      take: PER,
    }),
    categoryOptions(),
  ]);
  const base = `/admin/products?${new URLSearchParams(Object.entries({ q: sp.q ?? "", category: sp.category ?? "", status: sp.status ?? "" }).filter(([, v]) => v)).toString()}`;

  return (
    <div>
      <AdminTitle
        title="Products"
        subtitle={`${total} products`}
        action={
          <Link href="/admin/products/new" className="btn-primary">
            <Plus size={16} /> Add product
          </Link>
        }
      />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search name or SKU" className="input w-64 py-2" />
        <select name="category" defaultValue={sp.category ?? ""} className="input w-56 py-2">
          <option value="">All categories</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="input w-40 py-2">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button className="btn-outline px-4 py-2">Filter</button>
      </form>
      <Table head={["", "Product", "Category", "Price", "Stock", "Status", "Featured", "Best seller"]}>
        {products.map((p) => {
          const stock = totalStock(p);
          return (
            <tr key={p.id} className="hover:bg-cream/40">
              <td className="px-4 py-2">
                <span className="relative block h-12 w-12 overflow-hidden rounded-lg bg-cream">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="48px" className="object-cover" />}</span>
              </td>
              <td className="px-4 py-2">
                <Link href={`/admin/products/${p.id}`} className="font-medium text-brown hover:underline">{p.name}</Link>
                <p className="text-xs text-charcoal-400">{p.sku}{p.variants.length ? ` · ${p.variants.length} variants` : ""}</p>
              </td>
              <td className="px-4 py-2 text-charcoal-400">{p.category.name}</td>
              <td className="px-4 py-2">
                {formatMoney(p.salePrice ?? p.price)}
                {p.salePrice && <span className="ml-1 text-xs text-charcoal-300 line-through">{formatMoney(p.price)}</span>}
              </td>
              <td className="px-4 py-2"><Badge tone={stock === 0 ? "red" : stock <= 5 ? "gold" : "green"}>{stock}</Badge></td>
              {(["isActive", "isFeatured", "isBestSeller"] as const).map((flag) => (
                <td key={flag} className="px-4 py-2">
                  <ActionForm action={toggleProductFlag}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="flag" value={flag} />
                    <button className={`h-6 w-11 rounded-full p-0.5 transition ${p[flag] ? "bg-forest" : "bg-charcoal/20"}`} aria-label={`Toggle ${flag}`} aria-pressed={p[flag]}>
                      <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${p[flag] ? "translate-x-5" : ""}`} />
                    </button>
                  </ActionForm>
                </td>
              ))}
            </tr>
          );
        })}
        {products.length === 0 && (
          <tr><td colSpan={8} className="px-4 py-10 text-center text-charcoal-400">No products match.</td></tr>
        )}
      </Table>
      <Pager page={page} pages={Math.ceil(total / PER)} base={base} />
    </div>
  );
}
