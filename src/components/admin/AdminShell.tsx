"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3, Boxes, FolderTree, LayoutDashboard, LogOut, Mail, Menu, MessageSquareQuote, Package, Settings, ShoppingCart, Star, Ticket, Users, X, ExternalLink, Image as ImageIcon, Palette, Flower2 } from "lucide-react";
import clsx from "clsx";
import { Logo } from "@/components/ui";
import { useBrand } from "@/components/brand/BrandProvider";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, min: "STAFF" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, min: "STAFF" },
  { href: "/admin/products", label: "Products", icon: Package, min: "MANAGER" },
  { href: "/admin/inventory", label: "Stock", icon: Boxes, min: "STAFF" },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, min: "MANAGER" },
  { href: "/admin/customers", label: "Customers", icon: Users, min: "MANAGER" },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket, min: "MANAGER" },
  { href: "/admin/content", label: "Homepage & Banners", icon: ImageIcon, min: "MANAGER" },
  { href: "/admin/branding", label: "Branding & Logo", icon: Palette, min: "MANAGER" },
  { href: "/admin/designs", label: "Henna Designs Gallery", icon: Flower2, min: "MANAGER" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, min: "MANAGER" },
  { href: "/admin/messages", label: "Messages", icon: Mail, min: "MANAGER" },
  { href: "/admin/reports", label: "Sales Reports", icon: BarChart3, min: "MANAGER" },
  { href: "/admin/settings", label: "Settings", icon: Settings, min: "OWNER" },
] as const;

const RANK = { STAFF: 1, MANAGER: 2, OWNER: 3 } as const;

export function AdminShell({ admin, children }: { admin: { name: string; email: string; role: keyof typeof RANK }; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const brand = useBrand();
  const items = NAV.filter((n) => RANK[admin.role] >= RANK[n.min]);

  const nav = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <Link href="/admin" className="mb-4 flex items-center gap-3 rounded-2xl bg-ivory p-2">
        <Logo size={52} />
        <span>
          <span className="block font-display text-lg leading-tight text-plum">{brand.name}</span>
          <span className="text-[10px] uppercase tracking-[0.25em] text-charcoal-400">Admin</span>
        </span>
      </Link>
      {items.map((n) => {
        const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={() => setOpen(false)}
            className={clsx("flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition", active ? "bg-rose text-plum-900" : "text-blush/80 hover:bg-white/10 hover:text-blush")}
          >
            <n.icon size={18} /> {n.label}
          </Link>
        );
      })}
      <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-blush/80 hover:bg-white/10">
          <ExternalLink size={18} /> View store
        </a>
        <button
          onClick={async () => {
            await fetch("/api/admin-auth/logout", { method: "POST" });
            router.replace("/admin/login");
            router.refresh();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm text-blush/80 hover:bg-white/10"
        >
          <LogOut size={18} /> Sign out
        </button>
        <p className="px-4 pt-2 text-xs text-blush/50">
          {admin.name} · {admin.role.toLowerCase()}
        </p>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#FBF4F8]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 overflow-y-auto bg-wine lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-charcoal/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto bg-wine">{nav}</aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-plum/10 bg-ivory/90 px-4 backdrop-blur sm:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            {open ? <X /> : <Menu />}
          </button>
          <p className="hidden text-sm text-charcoal-400 sm:block">
            <MessageSquareQuote size={14} className="mr-1 inline text-rose-700" /> Changes you save here appear on the store immediately.
          </p>
          <span className="text-sm text-plum">{admin.email}</span>
        </header>
        <main className="p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
