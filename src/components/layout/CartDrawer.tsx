"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { toLines, useCart, type CartItem } from "@/store/cart";
import { useSession } from "@/store/session";
import { formatMoney } from "@/lib/format";
import type { Quote } from "@/lib/pricing";

export function CartDrawer() {
  const { items, drawerOpen, openDrawer, setQty, remove } = useCart();
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => openDrawer(false)} />
          <motion.aside
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-ivory shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            aria-label="Shopping cart"
          >
            <div className="flex items-center justify-between border-b border-brown/10 px-6 py-5">
              <h2 className="text-2xl">Your Bag</h2>
              <button className="btn-ghost" onClick={() => openDrawer(false)} aria-label="Close cart">
                <X />
              </button>
            </div>
            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <ShoppingBag size={48} className="text-gold" />
                <p className="font-display text-xl text-brown">Your bag is empty</p>
                <Link href="/shop" className="btn-primary" onClick={() => openDrawer(false)}>
                  Explore the collection
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-4 overflow-y-auto px-6 py-5" data-lenis-prevent>
                  {items.map((i) => (
                    <DrawerLine key={`${i.productId}:${i.variantId}`} item={i} onQty={(q) => setQty(i.productId, i.variantId, q)} onRemove={() => remove(i.productId, i.variantId)} />
                  ))}
                </ul>
                <div className="space-y-3 border-t border-brown/10 bg-cream/50 px-6 py-5">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span className="font-semibold text-brown">{formatMoney(subtotal)}</span>
                  </div>
                  <p className="text-xs text-charcoal-400">Delivery, coupons and final total are calculated at checkout.</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Link href="/cart" className="btn-outline" onClick={() => openDrawer(false)}>
                      View cart
                    </Link>
                    <Link href="/checkout" className="btn-primary" onClick={() => openDrawer(false)}>
                      Checkout
                    </Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function DrawerLine({ item, onQty, onRemove }: { item: CartItem; onQty: (q: number) => void; onRemove: () => void }) {
  return (
    <li className="flex gap-4">
      <Link href={`/product/${item.slug}`} className="shrink-0 overflow-hidden rounded-2xl bg-cream">
        {item.image && <Image src={item.image} alt={item.name} width={84} height={84} />}
      </Link>
      <div className="flex flex-1 flex-col">
        <Link href={`/product/${item.slug}`} className="font-display text-brown hover:text-gold-700">
          {item.name}
        </Link>
        {item.variantName && <span className="text-xs text-charcoal-400">{item.variantName}</span>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <QtyStepper value={item.quantity} max={item.maxQty} onChange={onQty} small />
          <span className="text-sm font-semibold text-brown">{formatMoney(item.price * item.quantity)}</span>
        </div>
      </div>
      <button onClick={onRemove} className="self-start p-1 text-charcoal-300 hover:text-red-600" aria-label={`Remove ${item.name}`}>
        <Trash2 size={16} />
      </button>
    </li>
  );
}

export function QtyStepper({ value, max = 20, onChange, small }: { value: number; max?: number; onChange: (v: number) => void; small?: boolean }) {
  const cap = Math.min(20, max || 20);
  return (
    <div className={`inline-flex items-center rounded-full border border-brown/20 bg-white ${small ? "h-8" : "h-11"}`}>
      <button type="button" className="grid h-full w-9 place-items-center text-brown disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <Minus size={14} />
      </button>
      <span className="w-8 text-center text-sm font-medium" aria-live="polite">{value}</span>
      <button type="button" className="grid h-full w-9 place-items-center text-brown disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= cap} aria-label="Increase quantity">
        <Plus size={14} />
      </button>
    </div>
  );
}

/** Keeps a signed-in customer's cart saved on the server so it follows them across devices. */
export function CartSync() {
  const user = useSession((s) => s.user);
  const items = useCart((s) => s.items);
  const replaceAll = useCart((s) => s.replaceAll);
  const [ready, setReady] = useState(false);
  const merged = useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      setReady(false);
      merged.current = null;
      return;
    }
    if (merged.current === user.id) return;
    merged.current = user.id;
    (async () => {
      try {
        const saved = (await (await fetch("/api/cart", { cache: "no-store" })).json()) as { items?: { productId: string; variantId: string | null; quantity: number }[] };
        const local = toLines(useCart.getState().items);
        const map = new Map<string, { productId: string; variantId: string | null; quantity: number }>();
        for (const l of [...(saved.items ?? []), ...local]) {
          const k = `${l.productId}:${l.variantId ?? ""}`;
          const prev = map.get(k);
          map.set(k, { ...l, quantity: Math.max(prev?.quantity ?? 0, l.quantity) });
        }
        if (map.size) {
          const res = await fetch("/api/cart/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [...map.values()] }) });
          const quote = (await res.json()) as Quote;
          if (res.ok) {
            replaceAll(
              quote.lines.map((l) => ({
                productId: l.productId,
                variantId: l.variantId,
                quantity: l.quantity,
                name: l.name,
                slug: l.slug,
                image: l.image,
                variantName: l.variantName,
                price: l.unitPrice,
                mrp: l.regularPrice,
                maxQty: l.available,
              })),
            );
          }
        }
      } catch {}
      setReady(true);
    })();
  }, [user, replaceAll]);

  useEffect(() => {
    if (!user || !ready) return;
    const t = setTimeout(() => {
      fetch("/api/cart", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: toLines(items) }) }).catch(() => undefined);
    }, 600);
    return () => clearTimeout(t);
  }, [items, user, ready]);

  return null;
}
