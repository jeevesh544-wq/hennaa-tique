import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Leaf, Gem, Truck, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { productsWhere, toCard } from "@/lib/catalog";
import { absoluteUrl, DEFAULT_LOGO, getSettings } from "@/lib/settings";
import { getInstagramPosts } from "@/lib/instagram";
import { HomeFilm } from "@/components/home/HomeFilm";
import { HennaDesigns } from "@/components/home/HennaDesigns";
import { CollectionCards, InstagramGrid, Offers, Testimonials } from "@/components/home/Sections";
import { ProductGrid } from "@/components/product/ProductCard";
import { Reveal } from "@/components/motion";
import { Logo, SectionHeading } from "@/components/ui";
import { NewsletterForm } from "@/components/forms/NewsletterForm";

export default async function HomePage() {
  const { homepage, store, branding, designs } = await getSettings();
  const now = new Date();
  const [featured, best, fresh, sale, banners, coupons, testimonials, hennaCount, nailsCount, insta] = await Promise.all([
    productsWhere({ isFeatured: true }, 8),
    productsWhere({ isBestSeller: true }, 8),
    productsWhere({}, 8, { createdAt: "desc" }),
    productsWhere({ salePrice: { not: null } }, 4, { updatedAt: "desc" }),
    prisma.banner.findMany({ where: { isActive: true, position: "promo" }, orderBy: { sortOrder: "asc" }, take: 2 }),
    prisma.coupon.findMany({
      where: { isActive: true, showOnHomepage: true, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      select: { code: true, description: true },
      take: 3,
    }),
    prisma.testimonial.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.count({ where: { isActive: true, category: { OR: [{ slug: "henna" }, { parent: { slug: "henna" } }] } } }),
    prisma.product.count({ where: { isActive: true, category: { OR: [{ slug: "press-on-nails" }, { parent: { slug: "press-on-nails" } }] } } }),
    getInstagramPosts(),
  ]);

  const handle = "@" + (store.instagram.split("instagram.com/")[1]?.replace(/\/$/, "") || "hennaa_tique");
  const instaPosts =
    insta ??
    [...featured, ...best].slice(0, 8).map((p) => ({ id: p.id, image: p.images[0]?.url ?? branding.logoUrl ?? DEFAULT_LOGO, link: store.instagram, caption: p.name }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Hennaa Tique",
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://hennaatique.com",
    ...(branding.logoUrl ? { logo: absoluteUrl(branding.logoUrl) } : {}),
    sameAs: [store.instagram, store.facebook, store.pinterest],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HomeFilm headline={homepage.heroHeadline} subheadline={homepage.heroSubheadline} />

      {/* Trust bar */}
      <section className="border-y border-plum/10 bg-ivory">
        <div className="container-lux grid grid-cols-2 gap-6 py-6 md:grid-cols-4">
          {[
            [Leaf, "100% Organic", "No PPD, no chemicals"],
            [Gem, "Hand-finished", "Small-batch luxury"],
            [Truck, "Worldwide Shipping", "Free in India above ₹999"],
            [ShieldCheck, "Secure Payments", "UPI · Cards · Net Banking"],
          ].map(([Icon, t, s]) => {
            const I = Icon as typeof Leaf;
            return (
              <div key={t as string} className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blush text-rose-700">
                  <I size={20} />
                </span>
                <span>
                  <span className="block text-sm font-medium text-plum">{t as string}</span>
                  <span className="text-xs text-charcoal-400">{s as string}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section id="collections" className="container-lux scroll-mt-24 py-20">
        <SectionHeading eyebrow="Our Collections" title="Two crafts, one obsession with detail" />
        <CollectionCards henna={{ count: hennaCount }} nails={{ count: nailsCount }} />
      </section>

      {/* Brand intro */}
      <section className="relative overflow-hidden bg-blush py-20">
        <div className="pointer-events-none absolute inset-0 bg-mehndi opacity-50" />
        <div className="container-lux relative grid items-center gap-12 md:grid-cols-2">
          <Reveal className="relative mx-auto aspect-square w-full max-w-md">
            <div className="absolute inset-0 rotate-6 rounded-[3rem] bg-rose/20" />
            <div className="absolute inset-0 -rotate-3 overflow-hidden rounded-[3rem] bg-ivory shadow-luxe">
              <div className="absolute inset-10"><Logo fill sizes="400px" priority={false} /></div>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="eyebrow mb-3">Our Story</p>
            <h2 className="text-3xl leading-tight md:text-5xl">{homepage.introTitle}</h2>
            <p className="mt-6 leading-relaxed text-charcoal-400">{homepage.introText}</p>
            <Link href="/about" className="btn-outline mt-8">
              Discover our story <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      <HennaDesigns gallery={designs} />

      {featured.length > 0 && (
        <section className="container-lux py-20">
          <SectionHeading eyebrow="Curated for you" title="Featured Products" />
          <ProductGrid products={featured.map(toCard)} priorityCount={4} />
        </section>
      )}

      {(banners.length > 0 || coupons.length > 0) && (
        <section className="container-lux pb-20">
          <SectionHeading eyebrow="Limited time" title="Special Offers & Discounts" subtitle="Tap a code to copy it, then apply it in your cart." />
          <Offers banners={banners} coupons={coupons} />
          {sale.length > 0 && (
            <div className="mt-10">
              <ProductGrid products={sale.map(toCard)} />
            </div>
          )}
        </section>
      )}

      {best.length > 0 && (
        <section className="bg-gradient-to-b from-ivory to-blush/60 py-20">
          <div className="container-lux">
            <SectionHeading
              eyebrow="Loved by thousands"
              title="Best Sellers"
              align="left"
              action={
                <Link href="/shop?filter=bestseller" className="btn-ghost">
                  View all <ArrowRight size={16} />
                </Link>
              }
            />
            <ProductGrid products={best.map(toCard)} />
          </div>
        </section>
      )}

      <section className="container-lux py-20">
        <SectionHeading
          eyebrow="Just in"
          title="New Arrivals"
          align="left"
          action={
            <Link href="/shop?sort=newest" className="btn-ghost">
              Shop new <ArrowRight size={16} />
            </Link>
          }
        />
        <ProductGrid products={fresh.map(toCard)} />
      </section>

      {testimonials.length > 0 && (
        <section className="bg-blush py-20">
          <div className="container-lux">
            <SectionHeading eyebrow="Kind words" title="What our customers say" />
          </div>
          <Testimonials items={testimonials} />
        </section>
      )}

      <section className="container-lux py-20">
        <SectionHeading eyebrow={handle} title="Follow us on Instagram" subtitle="Real stains, real sets, real brides — tag us to be featured." />
        <InstagramGrid posts={instaPosts} profile={store.instagram} handle={handle} />
      </section>

      <section className="container-lux">
        <Reveal className="relative overflow-hidden rounded-[2.5rem] bg-plum px-8 py-14 text-center text-ivory shadow-luxe md:px-16">
          <div className="pointer-events-none absolute inset-0 bg-mehndi opacity-30" />
          <div className="relative">
            <p className="eyebrow text-rose-100">Newsletter</p>
            <h2 className="mt-2 text-3xl text-ivory md:text-4xl">Be the first to know</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-ivory/80">Early access to new collections, bridal guides and subscriber-only offers. No spam, ever.</p>
            <div className="mt-8 flex justify-center">
              <NewsletterForm dark />
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
