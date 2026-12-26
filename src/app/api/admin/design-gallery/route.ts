import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { json, route } from "@/lib/http";
import { DEFAULT_DESIGN_GALLERY, DESIGN_TILE_LIMIT } from "@/lib/settings";

// Only pictures stored by this site: our upload folder, the bundled design stills, or our Cloudinary account.
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (u) => /^\/(uploads|film\/stills)\/[\w.-]+\.(png|jpe?g|webp|avif)$/i.test(u) || (!!process.env.CLOUDINARY_CLOUD_NAME && u.startsWith(`https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`)),
    "Upload the picture here first.",
  );
// A page on this site ("/collections/henna") or a full https link.
const link = z
  .string()
  .trim()
  .max(300)
  .refine((u) => /^\/(?!\/)[\w\-./?=&%#]*$/.test(u) || /^https:\/\/[^\s]+$/.test(u), "Links must start with / (a page on this site) or https://");
const text = (max: number) => z.string().trim().max(max);

const schema = z.object({
  eyebrow: text(60),
  title: text(80).min(1, "Add a section title"),
  intro: text(300),
  buttonLabel: text(40),
  buttonLink: link,
  tiles: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        image: imageUrl,
        title: text(60).min(1, "Every design needs a title"),
        note: text(80),
        link,
        tall: z.boolean(),
        visible: z.boolean(),
      }),
    )
    .max(DESIGN_TILE_LIMIT, `Up to ${DESIGN_TILE_LIMIT} designs`),
});

/** Save the homepage "Designs that bloom" gallery. */
export const PUT = route(async (req) => {
  const admin = await requireAdmin("MANAGER");
  const value = schema.parse(await req.json());
  await prisma.setting.upsert({ where: { key: "designs" }, update: { value }, create: { key: "designs", value } });
  console.info(`[designs] gallery saved by ${admin.email} (${value.tiles.filter((t) => t.visible).length} visible)`);
  revalidatePath("/");
  return json({ ok: true, gallery: value });
});

/** Go back to the original six designs and wording. */
export const DELETE = route(async () => {
  const admin = await requireAdmin("MANAGER");
  await prisma.setting.deleteMany({ where: { key: "designs" } });
  console.info(`[designs] gallery reset by ${admin.email}`);
  revalidatePath("/");
  return json({ ok: true, gallery: DEFAULT_DESIGN_GALLERY });
});
