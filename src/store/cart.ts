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
};

type CartState = {
  items: CartItem[];
  couponCode: string;
  drawerOpen: boolean;
  add: (item: CartItem) => void;
  setQty: (productId: string, variantId: string | null, qty: number) => void;
  remove: (productId: string, variantId: string | null) => void;
  replaceAll: (items: CartItem[]) => void;
  clear: () => void;
  setCoupon: (code: string) => void;
  openDrawer: (open: boolean) => void;
};

const same = (a: { productId: string; variantId: string | null }, productId: string, variantId: string | null) =>
  a.productId === productId && (a.variantId ?? null) === (variantId ?? null);

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: "",
      drawerOpen: false,
      add: (item) =>
        set((s) => {
          const existing = s.items.find((i) => same(i, item.productId, item.variantId));
          const cap = Math.min(20, item.maxQty || 20);
          if (existing) {
            return {
              drawerOpen: true,
              items: s.items.map((i) => (i === existing ? { ...i, ...item, quantity: Math.min(cap, i.quantity + item.quantity) } : i)),
            };
          }
          return { drawerOpen: true, items: [...s.items, { ...item, quantity: Math.min(cap, item.quantity) }] };
        }),
      setQty: (productId, variantId, qty) =>
        set((s) => ({
          items: s.items
            .map((i) => (same(i, productId, variantId) ? { ...i, quantity: Math.max(1, Math.min(20, i.maxQty || 20, qty)) } : i))
            .filter((i) => i.quantity > 0),
        })),
      remove: (productId, variantId) => set((s) => ({ items: s.items.filter((i) => !same(i, productId, variantId)) })),
      replaceAll: (items) => set({ items }),
      clear: () => set({ items: [], couponCode: "" }),
      setCoupon: (couponCode) => set({ couponCode }),
      openDrawer: (drawerOpen) => set({ drawerOpen }),
    }),
    { name: "ht-cart", version: 1, partialize: (s) => ({ items: s.items, couponCode: s.couponCode }) },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((s, i) => s + i.quantity, 0);
export const toLines = (items: CartItem[]) => items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity }));
