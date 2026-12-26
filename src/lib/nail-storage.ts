import crypto from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { HttpError } from "./http";

/**
 * Private storage for customers' nail design reference photos.
 *
 * Photos are never put in the public folder. Each one gets an unguessable token,
 *   "<l|c>-<owner tag>-<random>.<ext>"   (l = local disk, c = Cloudinary)
 * and is served only through /api/nail-images/<token> to its owner or an admin.
 * The owner tag is an HMAC of the user id, so ownership can be checked without a lookup.
 *
 * Local disk is for development. In production, set the Cloudinary keys: photos are
 * uploaded as "authenticated" assets that can only be fetched with a signed URL.
 */

export const NAIL_MAX_IMAGES = 5;
export const NAIL_MAX_BYTES = 4 * 1024 * 1024; // after in-browser resizing a photo is usually well under 1 MB
export const NAIL_TYPES: Record<string, "jpg" | "png" | "webp"> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const CONTENT_TYPE = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
const TOKEN = /^([lc])-([0-9a-f]{12})-([0-9a-f]{24})\.(jpg|png|webp)$/;
const LOCAL_DIR = path.join(process.cwd(), "storage", "nail-customizations");
const CLOUD_FOLDER = "hennaatique/customizations";

const cloud = () => {
  const name = process.env.CLOUDINARY_CLOUD_NAME, key = process.env.CLOUDINARY_API_KEY, secret = process.env.CLOUDINARY_API_SECRET;
  return name && key && secret ? { name, key, secret } : null;
};

export function ownerTag(userId: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return crypto.createHmac("sha256", secret).update(`nail-owner:${userId}`).digest("hex").slice(0, 12);
}

export const isNailToken = (t: unknown): t is string => typeof t === "string" && TOKEN.test(t);
export const ownsNailToken = (token: string, userId: string) => TOKEN.exec(token)?.[2] === ownerTag(userId);
export const nailImageUrl = (token: string) => `/api/nail-images/${token}`;

function signedCloudUrl(c: { name: string; secret: string }, token: string) {
  const ext = TOKEN.exec(token)![4];
  const publicId = `${CLOUD_FOLDER}/${token.slice(0, -(ext.length + 1))}`;
  const toSign = `${publicId}.${ext}`;
  const sig = crypto.createHash("sha1").update(toSign + c.secret).digest("base64").replace(/\+/g, "-").replace(/\//g, "_").slice(0, 8);
  return `https://res.cloudinary.com/${c.name}/image/authenticated/s--${sig}--/${toSign}`;
}

export async function saveNailImage(buf: Buffer, ext: "jpg" | "png" | "webp", userId: string) {
  const c = cloud();
  if (!c && process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "true") {
    throw new HttpError(503, "Photo uploads are not set up yet. Please try again later.");
  }
  const base = `${c ? "c" : "l"}-${ownerTag(userId)}-${crypto.randomBytes(12).toString("hex")}`;
  const token = `${base}.${ext}`;
  if (c) {
    const timestamp = Math.floor(Date.now() / 1000);
    const params = { folder: CLOUD_FOLDER, public_id: base, timestamp: String(timestamp), type: "authenticated" };
    const toSign = Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("&");
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(buf)], { type: CONTENT_TYPE[ext] }));
    for (const [k, v] of Object.entries(params)) form.append(k, v);
    form.append("api_key", c.key);
    form.append("signature", crypto.createHash("sha1").update(toSign + c.secret).digest("hex"));
    const res = await fetch(`https://api.cloudinary.com/v1_1/${c.name}/image/upload`, { method: "POST", body: form });
    if (!res.ok) {
      console.error("[nail-upload] cloudinary", res.status, await res.text());
      throw new HttpError(502, "The photo couldn't be uploaded. Please try again.");
    }
  } else {
    await mkdir(LOCAL_DIR, { recursive: true });
    await writeFile(path.join(LOCAL_DIR, token), buf);
  }
  return token;
}

export async function readNailImage(token: string): Promise<{ body: ArrayBuffer | Buffer; contentType: string } | null> {
  const m = TOKEN.exec(token);
  if (!m) return null;
  const contentType = CONTENT_TYPE[m[4] as keyof typeof CONTENT_TYPE];
  if (m[1] === "l") {
    try {
      return { body: await readFile(path.join(LOCAL_DIR, token)), contentType };
    } catch {
      return null;
    }
  }
  const c = cloud();
  if (!c) return null;
  const res = await fetch(signedCloudUrl(c, token));
  if (!res.ok) return null;
  return { body: await res.arrayBuffer(), contentType };
}

export async function deleteNailImage(token: string) {
  const m = TOKEN.exec(token);
  if (!m) return;
  if (m[1] === "l") {
    await unlink(path.join(LOCAL_DIR, token)).catch(() => undefined);
    return;
  }
  const c = cloud();
  if (!c) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${CLOUD_FOLDER}/${token.slice(0, -(m[4].length + 1))}`;
  const toSign = `public_id=${publicId}&timestamp=${timestamp}&type=authenticated`;
  const form = new FormData();
  form.append("public_id", publicId);
  form.append("type", "authenticated");
  form.append("timestamp", String(timestamp));
  form.append("api_key", c.key);
  form.append("signature", crypto.createHash("sha1").update(toSign + c.secret).digest("hex"));
  await fetch(`https://api.cloudinary.com/v1_1/${c.name}/image/destroy`, { method: "POST", body: form }).catch(() => undefined);
}
