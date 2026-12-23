import type { Metadata } from "next";
import { ShopView } from "@/components/shop/ShopView";
import type { ShopQuery } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Press-On Nails Collection – Luxury, Bridal & Everyday Sets",
  description: "Salon-quality reusable press-on nails: luxury, bridal, party wear, everyday, custom designed and seasonal sets plus application kits.",
  alternates: { canonical: "/collections/press-on-nails" },
};

export default async function NailsCollectionPage({ searchParams }: { searchParams: Promise<ShopQuery> }) {
  const query = await searchParams;
  return (
    <ShopView
      query={query}
      rootSlug="press-on-nails"
      title="Press-On Nails"
      eyebrow="Salon finish · Reusable"
      subtitle="Hand-finished sets from soft everyday nudes to pearl-studded bridal designs — applied in minutes, worn for weeks."
    />
  );
}
