import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { categoryOptions, rupees } from "@/lib/admin-data";
import { formatDate } from "@/lib/format";
import { AdminTitle, Panel } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdminPage("MANAGER");
  const { id } = await params;
  const { created } = await searchParams;
  const [p, categories, logs] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { sortOrder: "asc" } } } }),
    categoryOptions(),
    prisma.inventoryLog.findMany({ where: { productId: id }, orderBy: { createdAt: "desc" }, take: 10, include: { variant: { select: { name: true } }, admin: { select: { name: true } } } }),
  ]);
  if (!p) notFound();

  return (
    <div className="space-y-6">
      <AdminTitle title={p.name} subtitle={`Last updated ${formatDate(p.updatedAt, true)}`} action={<Link href="/admin/products" className="btn-ghost">← All products</Link>} />
      {created && <p className="rounded-xl bg-forest/10 px-4 py-3 text-sm text-forest">Product created and live in the store{p.isActive ? "" : " (currently inactive)"}.</p>}
      <ProductForm
        categories={categories}
        initial={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          sku: p.sku ?? "",
          shortDescription: p.shortDescription ?? "",
          description: p.description,
          price: rupees(p.price),
          salePrice: rupees(p.salePrice),
          stock: String(p.stock),
          categoryId: p.categoryId,
          tags: p.tags.join(", "),
          isFeatured: p.isFeatured,
          isBestSeller: p.isBestSeller,
          isActive: p.isActive,
          weightGrams: p.weightGrams ? String(p.weightGrams) : "",
          customNailsEnabled: p.customNailsEnabled,
          customNailsInstructions: p.customNailsInstructions ?? "",
          images: p.images.map((i) => ({ url: i.url, alt: i.alt ?? "" })),
          variants: p.variants.map((v) => ({
            id: v.id,
            name: v.name,
            size: v.size ?? "",
            quantity: v.quantity ? String(Number(v.quantity)) : "",
            unit: v.unit ?? "",
            color: v.color ?? "",
            colorHex: v.colorHex ?? "",
            sku: v.sku ?? "",
            price: rupees(v.price),
            salePrice: rupees(v.salePrice),
            stock: String(v.stock),
            isActive: v.isActive,
          })),
        }}
      />
      <Panel title="Stock history">
        {logs.length === 0 ? (
          <p className="text-sm text-charcoal-400">No stock movements yet.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap gap-3">
                <span className="w-36 text-charcoal-400">{formatDate(l.createdAt, true)}</span>
                <span className={l.change > 0 ? "text-forest" : "text-red-600"}>{l.change > 0 ? `+${l.change}` : l.change}</span>
                <span>{l.variant?.name ?? "Product"}</span>
                <span className="text-charcoal-400">{l.reason}{l.reference ? ` · ${l.reference}` : ""}{l.admin ? ` · ${l.admin.name}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
