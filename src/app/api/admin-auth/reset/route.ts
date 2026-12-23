import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, hashToken } from "@/lib/auth";
import { clientIp, HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(12, "Admin passwords must be at least 12 characters").max(128),
});

export const POST = route(async (req) => {
  rateLimit(`admin-reset:${clientIp(req)}`, 10, 15 * 60 * 1000);
  const { token, password } = schema.parse(await req.json());
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || !record.adminId || record.usedAt || record.expiresAt < new Date()) {
    throw new HttpError(400, "This reset link is invalid or has expired.");
  }
  await prisma.$transaction([
    prisma.admin.update({ where: { id: record.adminId }, data: { passwordHash: await hashPassword(password) } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  return json({ ok: true });
});
