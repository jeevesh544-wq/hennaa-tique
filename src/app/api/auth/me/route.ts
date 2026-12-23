import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { json, route } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await getCurrentUser();
  if (!user) return json({ user: null, wishlist: [] });
  const wishlist = await prisma.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true } });
  return json({ user: { id: user.id, name: user.name, email: user.email }, wishlist: wishlist.map((w) => w.productId) });
});
