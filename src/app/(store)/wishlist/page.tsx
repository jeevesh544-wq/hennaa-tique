import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { cardInclude, toCard } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/ProductCard";
import { EmptyState, PageHero } from "@/components/ui";

export const metadata = { title: "My Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  const user = await requireUserPage("/wishlist");
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id, product: { isActive: true } },
    include: { product: { include: cardInclude } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageHero eyebrow="Saved for later" title="My Wishlist" />
      <div className="container-lux py-12">
        {items.length === 0 ? (
          <EmptyState
            title="Your wishlist is empty"
            text="Tap the heart on any product to save it here."
            action={
              <Link href="/shop" className="btn-primary">
                Discover products
              </Link>
            }
          />
        ) : (
          <ProductGrid products={items.map((i) => toCard(i.product))} />
        )}
      </div>
    </>
  );
}
