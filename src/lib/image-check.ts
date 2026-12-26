/** Checks a file's first bytes really are the image type it claims to be (not just its name or MIME type). */
export function looksLikeImage(buf: Buffer, type: string) {
  const hex = buf.subarray(0, 12).toString("hex");
  if (type === "image/jpeg") return hex.startsWith("ffd8ff");
  if (type === "image/png") return hex.startsWith("89504e47");
  if (type === "image/webp") return hex.startsWith("52494646") && buf.subarray(8, 12).toString() === "WEBP";
  if (type === "image/avif") return buf.subarray(4, 12).toString().startsWith("ftyp");
  return false;
}
