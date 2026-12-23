"use client";
import { create } from "zustand";

type SessionUser = { id: string; name: string; email: string };

type SessionState = {
  loaded: boolean;
  user: SessionUser | null;
  wishlist: string[];
  load: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<"added" | "removed" | "login">;
  signOut: () => Promise<void>;
};

export const useSession = create<SessionState>()((set, get) => ({
  loaded: false,
  user: null,
  wishlist: [],
  load: async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      set({ loaded: true, user: data.user, wishlist: data.wishlist ?? [] });
    } catch {
      set({ loaded: true });
    }
  },
  toggleWishlist: async (productId) => {
    if (!get().user) return "login";
    const has = get().wishlist.includes(productId);
    set({ wishlist: has ? get().wishlist.filter((id) => id !== productId) : [...get().wishlist, productId] });
    const res = await fetch("/api/wishlist", {
      method: has ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    if (!res.ok) {
      set({ wishlist: has ? [...get().wishlist, productId] : get().wishlist.filter((id) => id !== productId) });
      if (res.status === 401) return "login";
    }
    return has ? "removed" : "added";
  },
  signOut: async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    set({ user: null, wishlist: [] });
  },
}));
