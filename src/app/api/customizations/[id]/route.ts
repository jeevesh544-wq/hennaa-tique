import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { prisma } from "@/lib/db";
import { nailCustomizationSchema } from "@/lib/validation";
import { checkCustomizationInput, customizationView } from "@/lib/nail-customizations";
import { deleteNailImage } from "@/lib/nail-storage";

type Ctx = { params: Promise<{ id: string }> };

async function own(id: string, userId: string) {
  const row = await prisma.nailCustomization.findUnique({ where: { id }, include: { _count: { select: { orderItems: true } } } });
  if (!row || row.userId !== userId) throw new HttpError(404, "Customization not found.");
  return row;
}

export const GET = route<Ctx>(async (_req, { params }) => {
  const user = await requireUser();
  return json(customizationView(await own((await params).id, user.id)));
});

/** Update the photos or note of a design that has not been ordered yet. */
export const PUT = route<Ctx>(async (req, { params }) => {
  const user = await requireUser();
  const row = await own((await params).id, user.id);
  if (row._count.orderItems > 0) throw new HttpError(409, "This design is part of an order and can't be changed.");
  const input = nailCustomizationSchema.parse(await req.json());
  if (input.productId !== row.productId) throw new HttpError(400, "This design belongs to another product.");
  await checkCustomizationInput(input, user.id);
  const updated = await prisma.nailCustomization.update({ where: { id: row.id }, data: { images: input.images, note: input.note || null } });
  // Tidy up photos that were removed from the design (unless an order still uses them).
  for (const t of row.images.filter((t) => !input.images.includes(t))) {
    if (!(await prisma.orderItem.count({ where: { customImages: { has: t } } }))) await deleteNailImage(t);
  }
  return json(customizationView(updated));
});
