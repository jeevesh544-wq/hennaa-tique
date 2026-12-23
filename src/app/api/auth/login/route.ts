import { prisma } from "@/lib/db";
import { startSession, verifyPasswordConstantTime } from "@/lib/auth";
import { clientIp, HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  const data = loginSchema.parse(await req.json());
  rateLimit(`login:${clientIp(req)}`, 20, 15 * 60 * 1000);
  rateLimit(`login:${data.email}`, 8, 15 * 60 * 1000);
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  const ok = await verifyPasswordConstantTime(data.password, user?.passwordHash);
  if (!user || !ok) throw new HttpError(401, "Incorrect email or password.");
  if (user.isBlocked) throw new HttpError(403, "This account has been suspended. Please contact support.");
  await startSession("customer", user.id, user.passwordHash);
  return json({ user: { id: user.id, name: user.name, email: user.email } });
});
