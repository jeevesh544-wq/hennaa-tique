import { requireUser } from "@/lib/auth";
import { json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { nailCustomizationSchema } from "@/lib/validation";
import { checkCustomizationInput, customizationView } from "@/lib/nail-customizations";
import { prisma } from "@/lib/db";

/** Save a new customized-nails design for a product (later attached to one cart line). */
export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`nail-save:${user.id}`, 60, 10 * 60 * 1000);
  const input = nailCustomizationSchema.parse(await req.json());
  await checkCustomizationInput(input, user.id);
  const row = await prisma.nailCustomization.create({
    data: { userId: user.id, productId: input.productId, images: input.images, note: input.note || null },
  });
  return json(customizationView(row), 201);
});
