import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { productsWhere, toCard } from "@/lib/catalog";
import { effectivePrice } from "@/lib/pricing";
import { formatDate } from "@/lib/format";
import { Badge, Breadcrumbs, SectionHeading, Stars } from "@/components/ui";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductPurchase } from "@/components/product/ProductPurchase";
import { ReviewForm } from "@/components/product/ReviewForm";
import { ProductGrid } from "@/components/product/ProductCard";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      category: { include: { parent: true } },
      reviews: { where: { isApproved: true }, orderBy: { createdAt: "desc" }, take: 30, include: { user: { select: { name: true } } } },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) return { title: "Product not found" };
  return {
    title: p.name,
    description: p.shortDescription ?? p.description.slice(0, 155),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.shortDescription ?? undefined, images: p.images.slice(0, 1).map((i) => ({ url: i.url })) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) notFound();

  const base = effectivePrice(p);
  const variants = p.variants.map((v) => {
    const ep = effectivePrice(p, v);
    return { id: v.id, name: v.name, size: v.size, measured: v.unit !== null, color: v.color, colorHex: v.colorHex, price: ep.unit, mrp: ep.regular, stock: v.stock };
  });
  const related = (await productsWhere({ categoryId: p.categoryId, id: { not: p.id } }, 4)).map(toCard);
  const fallbackRelated = related.length < 4 ? (await productsWhere({ id: { notIn: [p.id, ...related.map((r) => r.id)] }, category: { parentId: p.category.parentId } }, 4 - related.length)).map(toCard) : [];
  const breakdown = [5, 4, 3, 2, 1].map((n) => ({ n, count: p.reviews.filter((r) => r.rating === n).length }));
  const totalStock = variants.length ? variants.reduce((s, v) => s + v.stock, 0) : p.stock;

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hennaatique.com";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.images.map((i) => (i.url.startsWith("http") ? i.url : `${site}${i.url}`)),
    description: p.shortDescription ?? p.description.slice(0, 300),
    sku: p.sku ?? p.id,
    brand: { "@type": "Brand", name: "Hennaa Tique" },
    offers: {
      "@type": "Offer",
      url: `${site}/product/${p.slug}`,
      priceCurrency: "INR",
      price: ((variants.length ? Math.min(...variants.map((v) => v.price)) : base.unit) / 100).toFixed(2),
      availability: totalStock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(p.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg, reviewCount: p.ratingCount } } : {}),
  };

  return (
    <div className="container-lux py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          ...(p.category.parent
            ? [{ label: p.category.parent.name, href: p.category.parent.slug === "henna" ? "/collections/henna" : p.category.parent.slug === "press-on-nails" ? "/collections/press-on-nails" : `/shop?category=${p.category.parent.slug}` }]
            : []),
          { label: p.category.name, href: `/shop?category=${p.category.slug}` },
          { label: p.name },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} name={p.name} />
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <Badge tone="green">{p.category.name}</Badge>
            {p.isBestSeller && <Badge>Best seller</Badge>}
            {p.isFeatured && <Badge tone="plum">Featured</Badge>}
          </div>
          <h1 className="text-3xl leading-tight md:text-5xl">{p.name}</h1>
          {p.ratingCount > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-charcoal-400 hover:text-plum">
              <Stars value={p.ratingAvg} /> {p.ratingAvg.toFixed(1)} · {p.ratingCount} reviews
            </a>
          )}
          {p.shortDescription && <p className="mt-4 text-lg text-charcoal-400">{p.shortDescription}</p>}
          <div className="my-8 h-px bg-gradient-to-r from-rose/50 to-transparent" />
          <ProductPurchase
            product={{ id: p.id, slug: p.slug, name: p.name, image: p.images[0]?.url ?? null, price: base.unit, mrp: base.regular, stock: p.stock, variants }}
            customNails={p.customNailsEnabled ? { instructions: p.customNailsInstructions ?? "" } : null}
          />
        </div>
      </div>

      <section className="mt-20 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="mb-4 text-3xl">Product details</h2>
          <div className="prose-lux whitespace-pre-line">{p.description}</div>
          {p.sku && <p className="mt-6 text-xs text-charcoal-400">SKU: {p.sku}</p>}
        </div>
        <div className="card p-6">
          <h3 className="text-xl">Good to know</h3>
          <ul className="mt-4 space-y-3 text-sm text-charcoal-400">
            <li>✦ Dispatched within 1–2 business days (custom sets 7–10 days).</li>
            <li>✦ Free shipping in India on orders above ₹999.</li>
            <li>✦ Henna is made fresh — store cones in the freezer if not using within a week.</li>
            <li>✦ Unopened press-on nail sets can be returned within 7 days.</li>
          </ul>
        </div>
      </section>

      <section id="reviews" className="mt-20 scroll-mt-28">
        <h2 className="mb-8 text-3xl">Customer reviews</h2>
        <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
          <div className="space-y-6">
            <div className="card p-6 text-center">
              <p className="font-display text-5xl text-plum">{p.ratingAvg.toFixed(1)}</p>
              <Stars value={p.ratingAvg} size={18} />
              <p className="mt-1 text-xs text-charcoal-400">{p.ratingCount} ratings</p>
              <div className="mt-4 space-y-1.5">
                {breakdown.map((b) => (
                  <div key={b.n} className="flex items-center gap-2 text-xs">
                    <span className="w-6">{b.n}★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-blush">
                      <span className="block h-full rounded-full bg-rose" style={{ width: `${p.reviews.length ? (b.count / p.reviews.length) * 100 : 0}%` }} />
                    </span>
                    <span className="w-6 text-right text-charcoal-400">{b.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <ReviewForm productId={p.id} slug={p.slug} />
          </div>
          <div className="space-y-4">
            {p.reviews.length === 0 && <p className="text-charcoal-400">No written reviews yet — be the first to share your experience.</p>}
            {p.reviews.map((r) => (
              <article key={r.id} className="card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars value={r.rating} />
                  <span className="text-xs text-charcoal-400">{formatDate(r.createdAt)}</span>
                </div>
                {r.title && <h3 className="mt-2 text-lg">{r.title}</h3>}
                <p className="mt-2 text-sm leading-relaxed">{r.comment}</p>
                <p className="mt-3 flex items-center gap-1 text-xs text-charcoal-400">
                  {r.user.name.split(" ")[0]}
                  {r.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-forest">
                      · <BadgeCheck size={14} /> Verified purchase
                    </span>
                  )}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {[...related, ...fallbackRelated].length > 0 && (
        <section className="mt-24">
          <SectionHeading eyebrow="You may also love" title="Complete the look" />
          <ProductGrid products={[...related, ...fallbackRelated]} />
        </section>
      )}
    </div>
  );
}

export const dynamic = "force-dynamic";
