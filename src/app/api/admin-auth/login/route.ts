import { prisma } from "@/lib/db";
import { startSession, verifyPasswordConstantTime } from "@/lib/auth";
import { clientIp, HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { adminLoginSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  const { identifier, password } = adminLoginSchema.parse(await req.json());
  const id = identifier.toLowerCase();
  rateLimit(`admin-login:${clientIp(req)}`, 10, 15 * 60 * 1000);
  rateLimit(`admin-login:${id}`, 5, 15 * 60 * 1000);

  const admin = await prisma.admin.findFirst({ where: { OR: [{ email: id }, { username: id }] } });
  const ok = await verifyPasswordConstantTime(password, admin?.passwordHash);
  if (!admin || !ok || !admin.isActive) {
    console.warn(`[admin-login] failed attempt for "${id}" from ${clientIp(req)}`);
    throw new HttpError(401, "Invalid credentials.");
  }
  await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await startSession("admin", admin.id, admin.passwordHash, admin.role);
  return json({ ok: true });
});
