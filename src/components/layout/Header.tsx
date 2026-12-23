"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import clsx from "clsx";
import { Logo } from "@/components/ui";
import { cartCount, useCart } from "@/store/cart";
import { useSession } from "@/store/session";
import { formatMoney } from "@/lib/format";

export type NavCategory = { name: string; slug: string; children: { name: string; slug: string }[] };

export function Header({ categories }: { categories: NavCategory[] }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const pathname = usePathname();
  const items = useCart((s) => s.items);
  const openDrawer = useCart((s) => s.openDrawer);
  const { user, load, loaded } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!loaded) load();
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [load, loaded]);

  useEffect(() => {
    setMobile(false);
    setMenu(null);
    setSearchOpen(false);
  }, [pathname]);

  const count = mounted ? cartCount(items) : 0;
  const collectionHref = (slug: string) => (slug === "henna" ? "/collections/henna" : slug === "press-on-nails" ? "/collections/press-on-nails" : `/shop?category=${slug}`);

  return (
    <header className={clsx("sticky top-0 z-40 transition-all duration-500", scrolled ? "bg-ivory/85 shadow-[0_8px_30px_-20px_rgba(92,58,33,.5)] backdrop-blur-xl" : "bg-ivory/60 backdrop-blur")}>
      <div className="container-lux flex h-20 items-center justify-between gap-4">
        <button className="btn-ghost lg:hidden" aria-label="Open menu" onClick={() => setMobile(true)}>
          <Menu size={22} />
        </button>

        <Link href="/" className="flex items-center gap-2" aria-label="Hennaa Tique home">
          <Logo size={scrolled ? 56 : 68} className="transition-all duration-500" />
          <span className="hidden font-display text-xl tracking-wide text-brown sm:block">Hennaa Tique</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" onMouseLeave={() => setMenu(null)}>
          <NavLink href="/" active={pathname === "/"}>Home</NavLink>
          <NavLink href="/shop" active={pathname === "/shop"}>Shop All</NavLink>
          {categories.map((c) => (
            <div key={c.slug} className="relative" onMouseEnter={() => setMenu(c.slug)}>
              <Link href={collectionHref(c.slug)} className={clsx("flex items-center gap-1 rounded-full px-4 py-2 text-sm transition hover:text-gold-700", pathname.includes(c.slug) ? "text-gold-700" : "text-brown")}>
                {c.name} <ChevronDown size={14} />
              </Link>
              <AnimatePresence>
                {menu === c.slug && c.children.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, rotateX: -8 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.25 }}
                    style={{ transformPerspective: 800 }}
                    className="absolute left-1/2 top-full w-64 -translate-x-1/2 pt-3"
                  >
                    <div className="card overflow-hidden p-2">
                      {c.children.map((ch) => (
                        <Link key={ch.slug} href={`/shop?category=${ch.slug}`} className="block rounded-xl px-4 py-2.5 text-sm text-charcoal transition hover:bg-cream hover:text-brown">
                          {ch.name}
                        </Link>
                      ))}
                      <Link href={collectionHref(c.slug)} className="mt-1 block rounded-xl bg-cream/60 px-4 py-2.5 text-sm font-medium text-brown">
                        View all {c.name} →
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
          <NavLink href="/about" active={pathname === "/about"}>About</NavLink>
          <NavLink href="/contact" active={pathname === "/contact"}>Contact</NavLink>
        </nav>

        <div className="flex items-center gap-1">
          <button className="btn-ghost" aria-label="Search" onClick={() => setSearchOpen(true)}>
            <Search size={20} />
          </button>
          <Link href="/wishlist" className="btn-ghost hidden sm:inline-flex" aria-label="Wishlist">
            <Heart size={20} />
          </Link>
          <Link href={user ? "/account" : "/login"} className="btn-ghost" aria-label={user ? "My account" : "Sign in"}>
            <User size={20} />
            {user && <span className="hidden max-w-[90px] truncate text-xs xl:inline">{user.name.split(" ")[0]}</span>}
          </Link>
          <button className="btn-ghost relative" aria-label={`Cart, ${count} items`} onClick={() => openDrawer(true)}>
            <ShoppingBag size={20} />
            {count > 0 && (
              <motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-semibold text-brown-900">
                {count}
              </motion.span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobile && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-charcoal/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-[85%] max-w-sm flex-col overflow-y-auto bg-ivory p-6"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo size={64} />
                <button className="btn-ghost" onClick={() => setMobile(false)} aria-label="Close menu">
                  <X />
                </button>
              </div>
              <MobileLink href="/">Home</MobileLink>
              <MobileLink href="/shop">Shop All</MobileLink>
              {categories.map((c) => (
                <details key={c.slug} className="border-b border-brown/10 py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-display text-lg text-brown">
                    {c.name} <ChevronDown size={16} />
                  </summary>
                  <div className="pb-3 pl-3">
                    <Link className="block py-2 text-sm font-medium text-brown" href={collectionHref(c.slug)}>All {c.name}</Link>
                    {c.children.map((ch) => (
                      <Link key={ch.slug} className="block py-2 text-sm text-charcoal-400" href={`/shop?category=${ch.slug}`}>
                        {ch.name}
                      </Link>
                    ))}
                  </div>
                </details>
              ))}
              <MobileLink href="/wishlist">Wishlist</MobileLink>
              <MobileLink href="/track">Track Order</MobileLink>
              <MobileLink href="/about">About Us</MobileLink>
              <MobileLink href="/contact">Contact</MobileLink>
              <MobileLink href="/faq">FAQ</MobileLink>
              <div className="mt-auto pt-6">
                <Link href={user ? "/account" : "/login"} className="btn-primary w-full">
                  {user ? "My Account" : "Sign in / Register"}
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

function NavLink({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={clsx("relative rounded-full px-4 py-2 text-sm transition hover:text-gold-700", active ? "text-gold-700" : "text-brown")}>
      {children}
      {active && <motion.span layoutId="nav-underline" className="absolute inset-x-4 -bottom-0.5 h-px bg-gold" />}
    </Link>
  );
}

function MobileLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="border-b border-brown/10 py-3 font-display text-lg text-brown">
      {children}
    </Link>
  );
}

type Suggestion = { name: string; slug: string; price: number; image: string | null };

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (q.trim().length < 2) return setResults([]);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        setResults((await res.json()).results ?? []);
      } catch {}
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="container-lux mt-24 max-w-2xl"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <form
              className="card flex items-center gap-3 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
              }}
            >
              <Search className="ml-2 text-gold-700" size={20} />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search henna cones, bridal nails, kits…" className="flex-1 bg-transparent py-2 text-base outline-none" aria-label="Search products" />
              <button className="btn-primary px-5 py-2">Search</button>
            </form>
            {results.length > 0 && (
              <div className="card mt-2 overflow-hidden p-2">
                {results.map((r) => (
                  <Link key={r.slug} href={`/product/${r.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-cream">
                    {r.image && <Image src={r.image} alt="" width={48} height={48} className="rounded-lg bg-cream" />}
                    <span className="flex-1 text-sm">{r.name}</span>
                    <span className="text-sm font-medium text-brown">{formatMoney(r.price)}</span>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
