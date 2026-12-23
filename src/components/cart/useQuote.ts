"use client";
import { useEffect, useState } from "react";
import { toLines, useCart } from "@/store/cart";
import type { Quote } from "@/lib/pricing";

/**
 * Asks the server to price the cart. Also refreshes the local cart snapshot with the
 * server's prices and stock, and drops lines the server says are unavailable.
 */
export function useQuote(opts: { country?: string; cod?: boolean } = {}) {
  const items = useCart((s) => s.items);
  const couponCode = useCart((s) => s.couponCode);
  const replaceAll = useCart((s) => s.replaceAll);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify([toLines(items), couponCode, opts.country, opts.cod]);

  useEffect(() => {
    const lines = toLines(items);
    if (lines.length === 0) {
      setQuote(null);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/cart/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: lines, couponCode: couponCode || null, country: opts.country ?? null, cod: !!opts.cod }),
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const q = (await res.json()) as Quote;
        setQuote(q);
        // Reconcile the local snapshot with authoritative data.
        const next = q.lines.map((l) => {
          const local = items.find((i) => i.productId === l.productId && (i.variantId ?? null) === l.variantId);
          return {
            productId: l.productId,
            variantId: l.variantId,
            quantity: l.quantity,
            name: l.name,
            slug: l.slug,
            image: l.image ?? local?.image ?? null,
            variantName: l.variantName,
            price: l.unitPrice,
            mrp: l.regularPrice,
            maxQty: l.available,
          };
        });
        const changed = JSON.stringify(next) !== JSON.stringify(items);
        if (changed) replaceAll(next);
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { quote, loading };
}
