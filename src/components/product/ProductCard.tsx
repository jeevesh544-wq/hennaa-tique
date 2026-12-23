"use client";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag } from "lucide-react";
import clsx from "clsx";
import { Badge, Price, Stars } from "@/components/ui";
import { Tilt } from "@/components/motion";
import { useCart } from "@/store/cart";
import { useSession } from "@/store/session";
import { discountPercent } from "@/lib/format";
import type { CardData } from "@/lib/catalog";

export function ProductCard({ p, priority }: { p: CardData; priority?: boolean }) {
  const add = useCart((s) => s.add);
  const wished = useSession((s) => s.wishlist.includes(p.id));
  const toggle = useSession((s) => s.toggleWishlist);
  const router = useRouter();
  const off = discountPercent(p.mrp, p.price);
  const soldOut = p.stock <= 0;

  return (
    <Tilt className="group h-full" max={7}>
      <article className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-brown/10 bg-white shadow-[0_10px_40px_-28px_rgba(92,58,33,.6)] transition-shadow duration-500 hover:shadow-luxe">
        <Link href={`/product/${p.slug}`} className="relative block aspect-square overflow-hidden bg-cream" style={{ transform: "translateZ(30px)" }}>
          {p.image && (
            <Image
              src={p.image}
              alt={p.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              priority={priority}
              className={clsx("object-cover transition duration-700 group-hover:scale-105", p.hoverImage && "group-hover:opacity-0")}
            />
          )}
          {p.hoverImage && <Image src={p.hoverImage} alt="" fill sizes="25vw" className="object-cover opacity-0 transition duration-700 group-hover:scale-105 group-hover:opacity-100" />}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {off > 0 && <Badge tone="brown">{off}% off</Badge>}
            {p.isBestSeller && <Badge>Best seller</Badge>}
            {p.isNew && <Badge tone="green">New</Badge>}
          </div>
          {soldOut && <div className="absolute inset-0 grid place-items-center bg-ivory/60 font-display text-lg text-brown">Sold out</div>}
        </Link>

        <button
          onClick={async () => {
            if ((await toggle(p.id)) === "login") router.push(`/login?next=/product/${p.slug}`);
          }}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
          className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-brown shadow-md transition hover:scale-110"
        >
          <Heart size={18} className={wished ? "fill-red-500 text-red-500" : ""} />
        </button>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold-700">{p.category}</p>
          <Link href={`/product/${p.slug}`} className="mt-1 line-clamp-2 font-display text-base text-brown transition hover:text-gold-700 sm:text-lg">
            {p.name}
          </Link>
          {p.ratingCount > 0 && (
            <div className="mt-1.5">
              <Stars value={p.rating} count={p.ratingCount} size={12} />
            </div>
          )}
          <div className="mt-auto flex items-end justify-between gap-2 pt-3">
            <div>
              {p.hasVariants && <span className="block text-[10px] uppercase tracking-wider text-charcoal-400">From</span>}
              <Price price={p.price} mrp={p.mrp} />
            </div>
            {p.hasVariants ? (
              <Link href={`/product/${p.slug}`} className="btn-outline shrink-0 px-3 py-2 text-xs">
                Options
              </Link>
            ) : (
              <button
                disabled={soldOut}
                onClick={() =>
                  add({ productId: p.id, variantId: null, quantity: 1, name: p.name, slug: p.slug, image: p.image, variantName: null, price: p.price, mrp: p.mrp, maxQty: p.stock })
                }
                className="btn-primary shrink-0 px-3 py-2 text-xs"
                aria-label={`Add ${p.name} to cart`}
              >
                <ShoppingBag size={14} /> Add
              </button>
            )}
          </div>
        </div>
      </article>
    </Tilt>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: CardData[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
