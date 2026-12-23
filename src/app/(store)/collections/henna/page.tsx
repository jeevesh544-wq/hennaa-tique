import type { Metadata } from "next";
import { ShopView } from "@/components/shop/ShopView";
import type { ShopQuery } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Henna Collection – Organic Henna Cones & Bridal Henna",
  description: "Hand-rolled organic henna cones, triple-sifted henna powder, bridal henna sets, accessories and kits for a deep natural stain.",
  alternates: { canonical: "/collections/henna" },
};

export default async function HennaCollectionPage({ searchParams }: { searchParams: Promise<ShopQuery> }) {
  const query = await searchParams;
  return (
    <ShopView
      query={query}
      rootSlug="henna"
      title="Henna Collection"
      eyebrow="Organic · Chemical-free"
      subtitle="Hand-rolled cones, bridal collections, powders and kits — fresh from our studio for a rich, natural stain."
    />
  );
}
