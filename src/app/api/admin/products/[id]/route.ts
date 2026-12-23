import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { refreshStorefront, updateProduct } from "@/lib/admin-products";
import { productInputSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = route<Ctx>(async (req, { params }) => {
  const admin = await requireAdmin("MANAGER");
  const { id } = await params;
  const input = productInputSchema.parse(await req.json());
  const product = await updateProduct(id, input, admin.id);
  return json({ id: product.id, slug: product.slug });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  await requireAdmin("MANAGER");
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw new HttpError(404, "Product not found.");
  // Past orders keep their own copy of name, price and image, so history is preserved.
  await prisma.product.delete({ where: { id } });
  refreshStorefront(product.slug);
  return json({ ok: true });
});
