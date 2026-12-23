import { prisma } from "./db";

/** Recomputes a product's average rating from its approved reviews. */
export async function recalcRating(productId: string) {
  const agg = await prisma.review.aggregate({ where: { productId, isApproved: true }, _avg: { rating: true }, _count: true });
  await prisma.product.update({
    where: { id: productId },
    data: { ratingAvg: Math.round((agg._avg.rating ?? 0) * 10) / 10, ratingCount: agg._count },
  });
}
