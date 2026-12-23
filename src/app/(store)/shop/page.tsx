import type { Metadata } from "next";
import { ShopView } from "@/components/shop/ShopView";
import type { ShopQuery } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shop All",
  description: "Browse every Hennaa Tique product — organic henna cones, bridal henna, kits and luxury press-on nails.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopQuery> }) {
  const query = await searchParams;
  return <ShopView query={query} title="Shop All" eyebrow="The Boutique" subtitle="Organic henna and hand-finished press-on nails, crafted in small batches." />;
}
