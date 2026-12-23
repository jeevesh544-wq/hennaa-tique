import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { addressSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function own(userId: string, id: string) {
  const a = await prisma.address.findUnique({ where: { id } });
  if (!a || a.userId !== userId) throw new HttpError(404, "Address not found.");
  return a;
}

export const PUT = route<Ctx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  await own(user.id, id);
  const data = addressSchema.parse(await req.json());
  const address = await prisma.$transaction(async (tx) => {
    if (data.isDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    return tx.address.update({ where: { id }, data: { ...data, line2: data.line2 || null } });
  });
  return json({ address });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const a = await own(user.id, id);
  await prisma.address.delete({ where: { id } });
  if (a.isDefault) {
    const next = await prisma.address.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  return json({ ok: true });
});
