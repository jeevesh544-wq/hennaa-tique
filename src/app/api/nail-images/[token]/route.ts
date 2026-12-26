import { NextResponse } from "next/server";
import { getCurrentAdmin, getCurrentUser } from "@/lib/auth";
import { isNailToken, ownsNailToken, readNailImage } from "@/lib/nail-storage";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ token: string }> };

/** Serves a nail design photo only to the shopper who uploaded it, or to signed-in admins. */
export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const notFound = () => new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!isNailToken(token)) return notFound();
  const [admin, user] = await Promise.all([getCurrentAdmin(), getCurrentUser()]);
  if (!admin && !(user && ownsNailToken(token, user.id))) return notFound();
  const img = await readNailImage(token);
  if (!img) return notFound();
  return new NextResponse(new Uint8Array(img.body as ArrayBuffer), {
    headers: {
      "Content-Type": img.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
