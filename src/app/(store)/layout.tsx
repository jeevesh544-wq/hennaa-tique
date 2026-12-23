import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer, CartSync } from "@/components/layout/CartDrawer";
import { SmoothScroll } from "@/components/motion";
import { getCategoryTree } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, tree] = await Promise.all([getSettings(), getCategoryTree().catch(() => [])]);
  const categories = tree.map((c) => ({ name: c.name, slug: c.slug, children: c.children.map((ch) => ({ name: ch.name, slug: ch.slug })) }));
  return (
    <>
      <SmoothScroll />
      {settings.homepage.announcement && (
        <div className="bg-brown py-2 text-center text-[11px] uppercase tracking-[0.2em] text-cream">
          <span className="text-gold">✦</span> {settings.homepage.announcement} <span className="text-gold">✦</span>
        </div>
      )}
      <Header categories={categories} />
      <main className="min-h-[60vh]">{children}</main>
      <Footer store={settings.store} />
      <CartDrawer />
      <CartSync />
    </>
  );
}
