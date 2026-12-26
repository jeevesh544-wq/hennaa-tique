import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { json, route } from "@/lib/http";

// Only logos stored by this site: our upload folder, the original logo, or our Cloudinary account.
const logoUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (u) => /^\/(uploads|brand)\/[\w.-]+\.(png|jpe?g|webp|avif)$/i.test(u) || (!!process.env.CLOUDINARY_CLOUD_NAME && u.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`)),
    "Upload the logo here first.",
  );
const schema = z.object({ logoUrl: logoUrl.nullable() });

/** Add, replace or remove (logoUrl: null) the company logo. */
export const PUT = route(async (req) => {
  const admin = await requireAdmin("MANAGER");
  const { logoUrl: url } = schema.parse(await req.json());
  const value = { logoUrl: url };
  await prisma.setting.upsert({ where: { key: "branding" }, update: { value }, create: { key: "branding", value } });
  console.info(`[branding] logo ${url ? "set to " + url : "removed"} by ${admin.email}`);
  // The logo appears in every layout, so refresh every page.
  revalidatePath("/", "layout");
  return json({ ok: true, logoUrl: url });
});
