"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Display snapshot only — the server recalculates every price at checkout. */
export type CartItem = {
  productId: string;
  variantId: string | null;
  quantity: number;
  name: string;
  slug: string;
  image: string | null;
  variantName: string | null;
  price: number;
  mrp: number;
  maxQty: number;
  /** Nail design photos saved for this line (customized-nails products only). */
  customization?: CartCustomization | null;
};

export type CartCustomization = { id: string; images: string[]; note: string | null };

/** A cart line is one product + option + nail design; the same product with two designs is two lines. */
export const lineKey = (i: { productId: string; variantId?: string | null; customizationId?: string | null; customization?: { id: string } | null }) =>
  `${i.productId}:${i.variantId ?? ""}:${i.customizationId ?? i.customization?.id ?? ""}`;

type CartState = {
  items: CartItem[];
  couponCode: string;
  drawerOpen: boolean;
  add: (item: CartItem) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  replaceAll: (items: CartItem[]) => void;
  clear: () => void;
  setCoupon: (code: string) => void;
  openDrawer: (open: boolean) => void;
};


export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: "",
      drawerOpen: false,
      add: (item) =>
        set((s) => {
          const existing = s.items.find((i) => lineKey(i) === lineKey(item));
          const cap = Math.min(20, item.maxQty || 20);
          if (existing) {
            return {
              drawerOpen: true,
              items: s.items.map((i) => (i === existing ? { ...i, ...item, quantity: Math.min(cap, i.quantity + item.quantity) } : i)),
            };
          }
          return { drawerOpen: true, items: [...s.items, { ...item, quantity: Math.min(cap, item.quantity) }] };
        }),
      setQty: (key, qty) =>
        set((s) => ({
          items: s.items
            .map((i) => (lineKey(i) === key ? { ...i, quantity: Math.max(1, Math.min(20, i.maxQty || 20, qty)) } : i))
            .filter((i) => i.quantity > 0),
        })),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => lineKey(i) !== key) })),
      replaceAll: (items) => set({ items }),
      clear: () => set({ items: [], couponCode: "" }),
      setCoupon: (couponCode) => set({ couponCode }),
      openDrawer: (drawerOpen) => set({ drawerOpen }),
    }),
    { name: "ht-cart", version: 1, partialize: (s) => ({ items: s.items, couponCode: s.couponCode }) },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((s, i) => s + i.quantity, 0);
export const toLines = (items: CartItem[]) =>
  items.map((i) => ({ productId: i.productId, variantId: i.variantId, customizationId: i.customization?.id ?? null, quantity: i.quantity }));

/** Builds the local cart snapshot from a server quote line. */
export const fromQuoteLine = (
  l: { productId: string; variantId: string | null; quantity: number; name: string; slug: string; image: string | null; variantName: string | null; unitPrice: number; regularPrice: number; available: number; customization: { id: string; images: { url: string }[]; note: string | null } | null },
  fallbackImage?: string | null,
): CartItem => ({
  productId: l.productId,
  variantId: l.variantId,
  quantity: l.quantity,
  name: l.name,
  slug: l.slug,
  image: l.image ?? fallbackImage ?? null,
  variantName: l.variantName,
  price: l.unitPrice,
  mrp: l.regularPrice,
  maxQty: l.available,
  customization: l.customization ? { id: l.customization.id, images: l.customization.images.map((i) => i.url), note: l.customization.note } : null,
});
