import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { json, route } from "@/lib/http";
import { phoneSchema } from "@/lib/validation";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: phoneSchema.optional().or(z.literal("")),
});

export const PUT = route(async (req) => {
  const user = await requireUser();
  const data = schema.parse(await req.json());
  await prisma.user.update({ where: { id: user.id }, data: { name: data.name, phone: data.phone || null } });
  return json({ ok: true });
});
