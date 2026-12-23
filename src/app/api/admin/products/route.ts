import { requireAdmin } from "@/lib/auth";
import { json, route } from "@/lib/http";
import { createProduct } from "@/lib/admin-products";
import { productInputSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  const admin = await requireAdmin("MANAGER");
  const input = productInputSchema.parse(await req.json());
  const product = await createProduct(input, admin.id);
  return json({ id: product.id, slug: product.slug }, 201);
});
