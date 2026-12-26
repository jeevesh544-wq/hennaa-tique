import Link from "next/link";
import Image from "next/image";
import type { Prisma } from "@prisma/client";
import { ChevronRight, Plus, Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { totalStock } from "@/lib/catalog";
import { categoryOptions } from "@/lib/admin-data";
import { AdminTitle, Pager } from "@/components/admin/ui";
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
      <form className="mb-4 grid gap-2 rounded-2xl border border-plum/10 bg-white p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-300" />
          <input name="q" defaultValue={sp.q} placeholder="Search name or SKU" className="input py-2 pl-9" />
        </label>
        <select name="category" defaultValue={sp.category ?? ""} className="input py-2" aria-label="Category">
          <option value="">All categories</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="input py-2" aria-label="Status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <button className="btn-primary px-5 py-2 sm:col-span-2 lg:col-span-1">Filter</button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-plum/10 bg-white shadow-sm">
        <div className="hidden grid-cols-[56px_minmax(0,1fr)_120px_80px_190px] items-center gap-4 bg-blush/60 px-4 py-3 text-xs font-medium uppercase tracking-wider text-charcoal-400 xl:grid">
          <span />
          <span>Product</span>
          <span>Price</span>
          <span>Stock</span>
          <span className="grid grid-cols-3 text-center">
            <span>Active</span>
            <span>Featured</span>
            <span>Best</span>
          </span>
        </div>
        <ul className="divide-y divide-plum/5">
          {products.map((p) => {
            const stock = totalStock(p);
            return (
              <li key={p.id} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-x-4 gap-y-3 px-4 py-3 transition hover:bg-blush/30 xl:grid-cols-[56px_minmax(0,1fr)_120px_80px_190px]">
                <Link href={`/admin/products/${p.id}`} className="relative block h-14 w-14 overflow-hidden rounded-xl bg-blush" aria-hidden tabIndex={-1}>
                  {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="56px" className="object-cover" />}
                </Link>
                <div className="min-w-0">
                  <Link href={`/admin/products/${p.id}`} className="group flex items-center gap-1 font-medium text-plum">
                    <span className="truncate group-hover:underline">{p.name}</span>
                    <ChevronRight size={14} className="shrink-0 opacity-0 transition group-hover:opacity-100" />
                  </Link>
                  <p className="truncate text-xs text-charcoal-400">
                    {p.category.name}
                    {p.sku ? ` · ${p.sku}` : ""}
                    {p.variants.length ? ` · ${p.variants.length} variants` : ""}
                  </p>
                  {/* price and stock under the name on smaller screens */}
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm xl:hidden">
                    <span>
                      {formatMoney(p.salePrice ?? p.price)}
                      {p.salePrice && <span className="ml-1 text-xs text-charcoal-300 line-through">{formatMoney(p.price)}</span>}
                    </span>
                    <Badge tone={stock === 0 ? "red" : stock <= 5 ? "rose" : "green"}>{stock} in stock</Badge>
                  </p>
                </div>
                <div className="hidden text-sm xl:block">
                  {formatMoney(p.salePrice ?? p.price)}
                  {p.salePrice && <span className="block text-xs text-charcoal-300 line-through">{formatMoney(p.price)}</span>}
                </div>
                <div className="hidden xl:block">
                  <Badge tone={stock === 0 ? "red" : stock <= 5 ? "rose" : "green"}>{stock}</Badge>
                </div>
                <div className="col-span-2 grid grid-cols-3 gap-2 border-t border-plum/5 pt-3 xl:col-span-1 xl:border-0 xl:pt-0">
                  {(
                    [
                      ["isActive", "Active"],
                      ["isFeatured", "Featured"],
                      ["isBestSeller", "Best"],
                    ] as const
                  ).map(([flag, label]) => (
                    <ActionForm key={flag} action={toggleProductFlag}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="flag" value={flag} />
                      <button className="flex w-full items-center justify-center gap-2 text-xs text-charcoal-400" aria-label={`${label}: ${p[flag] ? "on" : "off"}`} aria-pressed={p[flag]}>
                        <span className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition ${p[flag] ? "bg-plum" : "bg-charcoal/20"}`}>
                          <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${p[flag] ? "translate-x-5" : ""}`} />
                        </span>
                        <span className="xl:hidden">{label}</span>
                      </button>
                    </ActionForm>
                  ))}
                </div>
              </li>
            );
          })}
          {products.length === 0 && <li className="px-4 py-10 text-center text-charcoal-400">No products match.</li>}
        </ul>
      </div>
      <Pager page={page} pages={Math.ceil(total / PER)} base={base} />
    </div>
  );
}
