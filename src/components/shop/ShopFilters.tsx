"use client";
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import clsx from "clsx";

type Cat = { name: string; slug: string; children: { name: string; slug: string }[] };

const QUICK = [
  { key: "", label: "All" },
  { key: "new", label: "New Arrivals" },
  { key: "bestseller", label: "Best Sellers" },
  { key: "sale", label: "On Sale" },
  { key: "featured", label: "Featured" },
];
const SORTS = [
  { key: "popular", label: "Popularity" },
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Price: Low to High" },
  { key: "price_desc", label: "Price: High to Low" },
  { key: "rating", label: "Top Rated" },
];

function useQueryNav() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };
  return { params, set };
}

export function SortBar({ total }: { total: number }) {
  const { params, set } = useQueryNav();
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {QUICK.map((q) => (
          <button
            key={q.key}
            onClick={() => set({ filter: q.key || null })}
            className={clsx(
              "whitespace-nowrap rounded-full border px-4 py-2 text-xs transition",
              (params.get("filter") ?? "") === q.key ? "border-brown bg-brown text-ivory" : "border-brown/15 bg-white text-brown hover:border-gold",
            )}
          >
            {q.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-charcoal-400">{total} products</span>
        <label className="sr-only" htmlFor="sort">Sort by</label>
        <select id="sort" value={params.get("sort") ?? "popular"} onChange={(e) => set({ sort: e.target.value === "popular" ? null : e.target.value })} className="input w-auto py-2 pr-8 text-xs">
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              Sort: {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function ShopFilters({ categories, rootSlug }: { categories: Cat[]; rootSlug?: string }) {
  const [open, setOpen] = useState(false);
  const panel = <FilterPanel categories={categories} rootSlug={rootSlug} onDone={() => setOpen(false)} />;
  return (
    <>
      <button className="btn-outline mb-4 w-full lg:hidden" onClick={() => setOpen(true)}>
        <SlidersHorizontal size={16} /> Filters
      </button>
      <aside className="hidden lg:block">{panel}</aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-charcoal/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.div className="fixed inset-y-0 left-0 z-50 w-[85%] max-w-sm overflow-y-auto bg-ivory p-6" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} data-lenis-prevent>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-2xl">Filters</h2>
                <button onClick={() => setOpen(false)} aria-label="Close filters">
                  <X />
                </button>
              </div>
              {panel}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function FilterPanel({ categories, rootSlug, onDone }: { categories: Cat[]; rootSlug?: string; onDone: () => void }) {
  const { params, set } = useQueryNav();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");
  const active = params.get("category") ?? "";
  const visible = rootSlug ? categories.filter((c) => c.slug === rootSlug) : categories;

  return (
    <div className="space-y-8 lg:sticky lg:top-28">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: q.trim() || null });
          onDone();
        }}
        className="relative"
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="input pr-10" aria-label="Search products" />
        <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-700" aria-label="Search">
          <Search size={18} />
        </button>
      </form>

      <div>
        <h3 className="label">Categories</h3>
        <ul className="space-y-1 text-sm">
          {!rootSlug && (
            <li>
              <button onClick={() => (set({ category: null }), onDone())} className={clsx("w-full rounded-lg px-3 py-2 text-left transition hover:bg-cream", !active && "bg-cream font-medium text-brown")}>
                All products
              </button>
            </li>
          )}
          {visible.map((c) => (
            <li key={c.slug}>
              <button
                onClick={() => (set({ category: rootSlug ? null : c.slug }), onDone())}
                className={clsx("w-full rounded-lg px-3 py-2 text-left font-display text-base transition hover:bg-cream", (active === c.slug || (rootSlug && !active)) && "bg-cream text-brown")}
              >
                {c.name}
              </button>
              <ul className="ml-3 border-l border-gold/30 pl-2">
                {c.children.map((ch) => (
                  <li key={ch.slug}>
                    <button onClick={() => (set({ category: ch.slug }), onDone())} className={clsx("w-full rounded-lg px-3 py-1.5 text-left text-charcoal-400 transition hover:text-brown", active === ch.slug && "font-medium text-brown")}>
                      {ch.name}
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          set({ min: min || null, max: max || null });
          onDone();
        }}
      >
        <h3 className="label">Price range (₹)</h3>
        <div className="flex items-center gap-2">
          <input type="number" min={0} inputMode="numeric" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} className="input py-2" aria-label="Minimum price" />
          <span className="text-charcoal-300">–</span>
          <input type="number" min={0} inputMode="numeric" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} className="input py-2" aria-label="Maximum price" />
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {[
            ["Under ₹500", "", "500"],
            ["₹500–₹1,500", "500", "1500"],
            ["Above ₹1,500", "1500", ""],
          ].map(([l, a, b]) => (
            <button key={l} type="button" onClick={() => (setMin(a), setMax(b), set({ min: a || null, max: b || null }), onDone())} className="rounded-full border border-brown/15 px-3 py-1 text-xs hover:border-gold">
              {l}
            </button>
          ))}
        </div>
        <button className="btn-primary mt-3 w-full py-2">Apply price</button>
      </form>

      {(params.toString().length > 0) && (
        <button
          onClick={() => {
            setQ("");
            setMin("");
            setMax("");
            set({ q: null, min: null, max: null, category: null, filter: null, sort: null });
            onDone();
          }}
          className="text-sm text-brown underline decoration-gold underline-offset-4"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}
