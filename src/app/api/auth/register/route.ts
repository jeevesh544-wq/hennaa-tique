import { prisma } from "@/lib/db";
import { hashPassword, startSession } from "@/lib/auth";
import { clientIp, HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  rateLimit(`register:${clientIp(req)}`, 10, 60 * 60 * 1000);
  const data = registerSchema.parse(await req.json());
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) throw new HttpError(409, "An account with this email already exists. Try signing in instead.");
  const user = await prisma.user.create({
    data: { name: data.name, email: data.email, phone: data.phone || null, passwordHash: await hashPassword(data.password) },
  });
  await startSession("customer", user.id, user.passwordHash);
  return json({ user: { id: user.id, name: user.name, email: user.email } }, 201);
});
