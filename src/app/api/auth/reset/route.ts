import { prisma } from "@/lib/db";
import { hashPassword, hashToken, startSession } from "@/lib/auth";
import { clientIp, HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { resetSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60 * 1000);
  const { token, password } = resetSchema.parse(await req.json());
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || !record.userId || record.usedAt || record.expiresAt < new Date()) {
    throw new HttpError(400, "This reset link is invalid or has expired. Please request a new one.");
  }
  const passwordHash = await hashPassword(password);
  const [user] = await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  await startSession("customer", user.id, passwordHash);
  return json({ ok: true });
});
