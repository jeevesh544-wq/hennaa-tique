import { prisma } from "@/lib/db";
import { newResetToken } from "@/lib/auth";
import { clientIp, json, route } from "@/lib/http";
import { notifyPasswordReset } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { forgotSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  rateLimit(`admin-forgot:${clientIp(req)}`, 5, 15 * 60 * 1000);
  const { email } = forgotSchema.parse(await req.json());
  const admin = await prisma.admin.findUnique({ where: { email } });
  if (admin?.isActive) {
    const { token, tokenHash, expiresAt } = newResetToken();
    await prisma.passwordResetToken.deleteMany({ where: { adminId: admin.id, usedAt: null } });
    await prisma.passwordResetToken.create({ data: { tokenHash, expiresAt, adminId: admin.id } });
    const site = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
    await notifyPasswordReset(admin.email, `${site}/admin/reset-password?token=${token}`, true);
  }
  return json({ ok: true, message: "If that email belongs to an administrator, a reset link has been sent." });
});
