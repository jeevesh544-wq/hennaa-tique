"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Lock, Trash2 } from "lucide-react";
import { lineKey, useCart } from "@/store/cart";
import { NailDesignBadge } from "@/components/product/NailDesignBadge";
import { useQuote } from "@/components/cart/useQuote";
import { CouponBox, SummaryRows } from "@/components/cart/OrderSummary";
import { QtyStepper } from "@/components/layout/CartDrawer";
import { EmptyState, PageHero, Price } from "@/components/ui";
import { formatMoney } from "@/lib/format";

export default function CartPage() {
  const [mounted, setMounted] = useState(false);
  const { items, setQty, remove, couponCode, setCoupon, add } = useCart();
  const { quote, loading } = useQuote();
  useEffect(() => setMounted(true), []);

  if (!mounted) return <PageHero title="Your Shopping Bag" />;

  return (
    <>
      <PageHero eyebrow="Almost yours" title="Your Shopping Bag" />
      <div className="container-lux py-12">
        {items.length === 0 ? (
          <EmptyState
            title="Your bag is empty"
            text="Discover hand-rolled henna and luxurious press-on nails."
            action={
              <Link href="/shop" className="btn-primary">
                Start shopping
              </Link>
            }
          />
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
            <div>
              {quote?.issues.map((m) => (
                <p key={m} className="mb-3 rounded-xl bg-rose/10 px-4 py-3 text-sm text-rose-700">
                  {m}
                </p>
              ))}
              <ul className="divide-y divide-plum/10 rounded-3xl border border-plum/10 bg-white">
                <AnimatePresence initial={false}>
                  {items.map((i) => {
                    const line = quote?.lines.find((l) => lineKey({ ...l, customizationId: l.customization?.id }) === lineKey(i));
                    return (
                      <motion.li key={lineKey(i)} layout exit={{ opacity: 0, x: -40 }} className="flex gap-4 p-4 sm:gap-6 sm:p-6">
                        <Link href={`/product/${i.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-blush sm:h-32 sm:w-32">
                          {i.image && <Image src={i.image} alt={i.name} fill sizes="128px" className="object-cover" />}
                        </Link>
                        <div className="flex flex-1 flex-col gap-2">
                          <div className="flex items-start justify-between gap-3">
                            <Link href={`/product/${i.slug}`} className="font-display text-lg text-plum hover:text-rose-700">
                              {i.name}
                            </Link>
                            <button onClick={() => remove(lineKey(i))} className="p-1 text-charcoal-300 hover:text-red-600" aria-label={`Remove ${i.name}`}>
                              <Trash2 size={18} />
                            </button>
                          </div>
                          {line && line.options.length > 1 ? (
                            <select
                              aria-label="Choose option"
                              value={i.variantId ?? ""}
                              onChange={(e) => {
                                const v = line.options.find((o) => o.id === e.target.value);
                                if (!v) return;
                                remove(lineKey(i));
                                add({ ...i, variantId: v.id, variantName: v.name });
                              }}
                              className="input w-fit py-1.5 text-xs"
                            >
                              {line.options.map((o) => (
                                <option key={o.id} value={o.id} disabled={!o.inStock}>
                                  {o.name}
                                  {!o.inStock ? " (sold out)" : ""}
                                </option>
                              ))}
                            </select>
                          ) : (
                            i.variantName && <span className="text-xs text-charcoal-400">{i.variantName}</span>
                          )}
                          {i.customization && <NailDesignBadge images={i.customization.images} note={i.customization.note} size="md" />}
                          <Price price={i.price} mrp={i.mrp} />
                          <div className="mt-auto flex items-center justify-between">
                            <QtyStepper value={i.quantity} max={i.maxQty} onChange={(q) => setQty(lineKey(i), q)} small />
                            <span className="font-semibold text-plum">{formatMoney(i.price * i.quantity)}</span>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
              <Link href="/shop" className="btn-ghost mt-6">
                <ArrowLeft size={16} /> Continue shopping
              </Link>
            </div>

            <aside className="card h-fit space-y-6 p-6 lg:sticky lg:top-28">
              <h2 className="text-2xl">Order summary</h2>
              <CouponBox key={couponCode} code={couponCode} applied={!!quote?.coupon} error={quote?.couponError ?? null} onApply={setCoupon} />
              {quote ? <SummaryRows quote={quote} /> : <div className="h-48 animate-pulse rounded-xl bg-blush" />}
              <p className="text-xs text-charcoal-400">Delivery shown for India. International delivery is calculated at checkout.</p>
              <Link href="/checkout" className={`btn-primary w-full py-4 ${loading ? "pointer-events-none opacity-70" : ""}`}>
                <Lock size={16} /> Proceed to Checkout <ArrowRight size={16} />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
