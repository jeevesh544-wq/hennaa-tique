import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { looksLikeImage } from "@/lib/image-check";
import { rateLimit } from "@/lib/rate-limit";
import { deleteNailImage, isNailToken, NAIL_MAX_BYTES, NAIL_TYPES, nailImageUrl, ownsNailToken, saveNailImage } from "@/lib/nail-storage";

export const dynamic = "force-dynamic";

/** Upload ONE nail design reference photo (the popup sends photos one at a time so each can show its own progress). */
export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`nail-upload:${user.id}`, 40, 10 * 60 * 1000);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No photo received.");
  const ext = NAIL_TYPES[file.type];
  if (!ext) throw new HttpError(400, "Only JPG, PNG or WebP photos are allowed.");
  if (file.size > NAIL_MAX_BYTES) throw new HttpError(400, "That photo is too large (max 4 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!looksLikeImage(buf, file.type)) throw new HttpError(400, "That file doesn't look like a valid photo.");
  const token = await saveNailImage(buf, ext, user.id);
  return json({ token, url: nailImageUrl(token) }, 201);
});

/** Remove a photo the shopper uploaded but has not saved into a design yet. */
export const DELETE = route(async (req) => {
  const user = await requireUser();
  const token = new URL(req.url).searchParams.get("token");
  if (!isNailToken(token) || !ownsNailToken(token, user.id)) throw new HttpError(404, "Photo not found.");
  // Photos that are part of a saved design (or an order) are kept.
  const inUse = await prisma.nailCustomization.count({ where: { images: { has: token } } });
  const ordered = await prisma.orderItem.count({ where: { customImages: { has: token } } });
  if (!inUse && !ordered) await deleteNailImage(token);
  return json({ ok: true });
});
