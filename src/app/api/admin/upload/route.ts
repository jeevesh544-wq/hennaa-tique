import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { looksLikeImage } from "@/lib/image-check";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

async function uploadToCloudinary(buf: Buffer, type: string, kind: "products" | "branding" | "designs") {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME!;
  const key = process.env.CLOUDINARY_API_KEY!;
  const secret = process.env.CLOUDINARY_API_SECRET!;
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `hennaatique/${kind}`;
  const signature = crypto.createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(buf)], { type }));
  form.append("api_key", key);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  if (!res.ok) {
    console.error("[upload] cloudinary", res.status, await res.text());
    throw new HttpError(502, "Image upload failed. Please try again.");
  }
  const data = (await res.json()) as { secure_url: string };
  return data.secure_url.replace("/upload/", kind === "branding" ? "/upload/f_auto,q_auto,w_800/" : "/upload/f_auto,q_auto,w_1600/");
}

export const POST = route(async (req) => {
  await requireAdmin("MANAGER");
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  const k = form.get("kind");
  const kind = k === "branding" ? "branding" : k === "designs" ? "designs" : "products";
  if (!files.length) throw new HttpError(400, "No files received.");
  if (files.length > 10) throw new HttpError(400, "Upload up to 10 images at a time.");

  const useCloud = !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
  if (!useCloud && process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "true") {
    throw new HttpError(503, "Image storage is not configured. Add your Cloudinary keys (see SETUP.md).");
  }

  const urls: string[] = [];
  for (const file of files) {
    const ext = TYPES[file.type];
    if (!ext) throw new HttpError(400, `${file.name}: only JPG, PNG, WebP or AVIF images are allowed.`);
    if (file.size > MAX_BYTES) throw new HttpError(400, `${file.name} is larger than 5 MB.`);
    const buf = Buffer.from(await file.arrayBuffer());
    if (!looksLikeImage(buf, file.type)) throw new HttpError(400, `${file.name} doesn't look like a valid image.`);

    if (useCloud) {
      urls.push(await uploadToCloudinary(buf, file.type, kind));
    } else {
      const dir = path.join(process.cwd(), "public", "uploads");
      await mkdir(dir, { recursive: true });
      const name = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
      await writeFile(path.join(dir, name), buf);
      urls.push(`/uploads/${name}`);
    }
  }
  return json({ urls }, 201);
});
