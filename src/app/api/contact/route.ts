import { prisma } from "@/lib/db";
import { clientIp, json, route } from "@/lib/http";
import { sendEmail } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validation";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const POST = route(async (req) => {
  rateLimit(`contact:${clientIp(req)}`, 5, 30 * 60 * 1000);
  const data = contactSchema.parse(await req.json());
  await prisma.contactMessage.create({ data: { ...data, phone: data.phone || null } });
  if (process.env.ADMIN_NOTIFY_EMAIL) {
    await sendEmail(
      process.env.ADMIN_NOTIFY_EMAIL,
      `Contact form: ${data.subject}`,
      "New message from the website",
      `<p><b>${esc(data.name)}</b> &lt;${esc(data.email)}&gt; ${data.phone ? esc(data.phone) : ""}</p><p><b>${esc(data.subject)}</b></p><p>${esc(data.message).replace(/\n/g, "<br/>")}</p>`,
    );
  }
  return json({ ok: true, message: "Thank you — we'll get back to you within one business day." });
});
