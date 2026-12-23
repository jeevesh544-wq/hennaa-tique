import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";

export const dynamic = "force-dynamic";
const schema = z.object({ productId: z.string().min(1).max(40) });

export const GET = route(async () => {
  const user = await requireUser();
  const items = await prisma.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true } });
  return json({ productIds: items.map((i) => i.productId) });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const { productId } = schema.parse(await req.json());
  const product = await prisma.product.findFirst({ where: { id: productId, isActive: true } });
  if (!product) throw new HttpError(404, "Product not found.");
  const count = await prisma.wishlistItem.count({ where: { userId: user.id } });
  if (count >= 200) throw new HttpError(400, "Your wishlist is full.");
  await prisma.wishlistItem.upsert({ where: { userId_productId: { userId: user.id, productId } }, update: {}, create: { userId: user.id, productId } });
  return json({ ok: true });
});

export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { productId } = schema.parse(await req.json());
  await prisma.wishlistItem.deleteMany({ where: { userId: user.id, productId } });
  return json({ ok: true });
});
