import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { reviewSchema } from "@/lib/validation";
import { recalcRating } from "@/lib/reviews";

export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`review:${user.id}`, 10, 60 * 60 * 1000);
  const data = reviewSchema.parse(await req.json());
  const product = await prisma.product.findFirst({ where: { id: data.productId, isActive: true } });
  if (!product) throw new HttpError(404, "Product not found.");

  const purchased = await prisma.orderItem.count({
    where: { productId: data.productId, order: { userId: user.id, status: { in: ["DELIVERED", "SHIPPED", "OUT_FOR_DELIVERY", "PROCESSING", "PAYMENT_CONFIRMED", "PLACED"] } } },
  });
  const { checkout } = await getSettings();

  await prisma.review.upsert({
    where: { productId_userId: { productId: data.productId, userId: user.id } },
    update: { rating: data.rating, title: data.title || null, comment: data.comment, isApproved: checkout.reviewsAutoApprove, verifiedPurchase: purchased > 0 },
    create: { productId: data.productId, userId: user.id, rating: data.rating, title: data.title || null, comment: data.comment, isApproved: checkout.reviewsAutoApprove, verifiedPurchase: purchased > 0 },
  });
  await recalcRating(data.productId);
  revalidatePath(`/product/${product.slug}`);
  return json({
    ok: true,
    message: checkout.reviewsAutoApprove ? "Thank you! Your review is live." : "Thank you! Your review will appear once approved.",
  });
});
