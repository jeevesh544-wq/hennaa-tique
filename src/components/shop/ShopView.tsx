import Link from "next/link";
import { Suspense } from "react";
import { getCategoryTree, searchProducts, toCard, type ShopQuery } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/ProductCard";
import { ShopFilters, SortBar } from "@/components/shop/ShopFilters";
import { EmptyState, PageHero } from "@/components/ui";

export async function ShopView({ query, rootSlug, title, subtitle, eyebrow }: { query: ShopQuery; rootSlug?: string; title: string; subtitle?: string; eyebrow?: string }) {
  const [tree, result] = await Promise.all([getCategoryTree(), searchProducts(query, { rootCategory: rootSlug })]);
  const categories = tree.map((c) => ({ name: c.name, slug: c.slug, children: c.children.map((ch) => ({ name: ch.name, slug: ch.slug })) }));
  const activeCat = tree.flatMap((c) => [c, ...c.children]).find((c) => c.slug === query.category);

  const pageHref = (page: number) => {
    const sp = new URLSearchParams(Object.entries(query).filter(([, v]) => v) as [string, string][]);
    sp.set("page", String(page));
    return `?${sp.toString()}`;
  };

  return (
    <>
      <PageHero eyebrow={eyebrow} title={activeCat?.name ?? title} subtitle={activeCat?.description ?? subtitle} />
      <div className="container-lux grid gap-10 py-12 lg:grid-cols-[260px_1fr]">
        <Suspense>
          <ShopFilters categories={categories} rootSlug={rootSlug} />
        </Suspense>
        <div className="min-w-0">
          <Suspense>
            <SortBar total={result.total} />
          </Suspense>
          {query.q && (
            <p className="mb-4 text-sm text-charcoal-400">
              Results for <span className="font-medium text-brown">“{query.q}”</span>
            </p>
          )}
          {result.products.length === 0 ? (
            <EmptyState
              title="No products found"
              text="Try a different search or remove some filters."
              action={
                <Link href={rootSlug ? "?" : "/shop"} className="btn-primary">
                  Clear filters
                </Link>
              }
            />
          ) : (
            <ProductGrid products={result.products.map(toCard)} priorityCount={4} />
          )}

          {result.pages > 1 && (
            <nav className="mt-12 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
              {result.page > 1 && (
                <Link href={pageHref(result.page - 1)} className="btn-outline px-4 py-2" scroll>
                  ← Prev
                </Link>
              )}
              {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={pageHref(n)}
                  aria-current={n === result.page ? "page" : undefined}
                  className={`grid h-10 w-10 place-items-center rounded-full text-sm transition ${n === result.page ? "bg-brown text-ivory" : "bg-white text-brown ring-1 ring-brown/15 hover:ring-gold"}`}
                >
                  {n}
                </Link>
              ))}
              {result.page < result.pages && (
                <Link href={pageHref(result.page + 1)} className="btn-outline px-4 py-2">
                  Next →
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </>
  );
}
