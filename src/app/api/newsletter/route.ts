import { z } from "zod";
import { prisma } from "@/lib/db";
import { clientIp, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  rateLimit(`newsletter:${clientIp(req)}`, 5, 10 * 60 * 1000);
  const { email } = z.object({ email: emailSchema }).parse(await req.json());
  await prisma.newsletterSubscriber.upsert({ where: { email }, update: {}, create: { email } });
  return json({ ok: true, message: "You're on the list! Look out for exclusive offers." });
});
