import { prisma } from "@/lib/db";
import { newResetToken } from "@/lib/auth";
import { clientIp, json, route } from "@/lib/http";
import { notifyPasswordReset } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { forgotSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60 * 1000);
  const { email } = forgotSchema.parse(await req.json());
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.isBlocked) {
    const { token, tokenHash, expiresAt } = newResetToken();
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
    await prisma.passwordResetToken.create({ data: { tokenHash, expiresAt, userId: user.id } });
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
    await notifyPasswordReset(user.email, `${site}/reset-password?token=${token}`);
  }
  // Same response whether or not the account exists, so emails can't be enumerated.
  return json({ ok: true, message: "If an account exists for that email, a reset link is on its way." });
});
