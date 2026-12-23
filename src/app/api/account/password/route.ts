import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, requireUser, startSession, verifyPassword } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { passwordSchema } from "@/lib/validation";

const schema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: passwordSchema });

export const PUT = route(async (req) => {
  const user = await requireUser();
  rateLimit(`pw-change:${user.id}`, 5, 15 * 60 * 1000);
  const { currentPassword, newPassword } = schema.parse(await req.json());
  const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(currentPassword, row.passwordHash))) throw new HttpError(400, "Your current password is incorrect.");
  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await startSession("customer", user.id, passwordHash); // other devices are signed out
  return json({ ok: true });
});
