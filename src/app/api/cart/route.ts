import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { json, route } from "@/lib/http";
import { cartSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Saved cart for signed-in customers (so it follows them across devices). */
export const GET = route(async () => {
  const user = await requireUser();
  const cart = await prisma.cart.findUnique({ where: { userId: user.id }, include: { items: true } });
  return json({ items: (cart?.items ?? []).map((i) => ({ productId: i.productId, variantId: i.variantId, customizationId: i.customizationId, quantity: i.quantity })) });
});

export const PUT = route(async (req) => {
  const user = await requireUser();
  const items = cartSchema.parse((await req.json()).items);
  // Only keep references to products/variants that exist.
  const products = await prisma.product.findMany({ where: { id: { in: items.map((i) => i.productId) } }, select: { id: true, variants: { select: { id: true } } } });
  // Nail designs must be the shopper's own and belong to that product.
  const designIds = items.map((i) => i.customizationId).filter(Boolean) as string[];
  const designs = designIds.length ? await prisma.nailCustomization.findMany({ where: { id: { in: designIds }, userId: user.id }, select: { id: true, productId: true } }) : [];
  const valid = items.filter((i) => {
    const p = products.find((x) => x.id === i.productId);
    const designOk = !i.customizationId || designs.some((d) => d.id === i.customizationId && d.productId === i.productId);
    return p && designOk && (!i.variantId || p.variants.some((v) => v.id === i.variantId));
  });
  await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    if (valid.length) {
      await tx.cartItem.createMany({
        data: valid.map((i) => ({ cartId: cart.id, productId: i.productId, variantId: i.variantId ?? null, customizationId: i.customizationId ?? null, quantity: i.quantity })),
      });
    }
  });
  return json({ ok: true });
});
