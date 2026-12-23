import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { addressSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await requireUser();
  const addresses = await prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return json({ addresses });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const data = addressSchema.parse(await req.json());
  const count = await prisma.address.count({ where: { userId: user.id } });
  if (count >= 10) throw new HttpError(400, "You can save up to 10 addresses.");
  const makeDefault = data.isDefault || count === 0;
  const address = await prisma.$transaction(async (tx) => {
    if (makeDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    return tx.address.create({ data: { ...data, line2: data.line2 || null, isDefault: makeDefault, userId: user.id } });
  });
  return json({ address }, 201);
});
