import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, CUSTOMER_COOKIE, verifySession } from "@/lib/jwt";

const ADMIN_PUBLIC = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];
const CUSTOMER_PRIVATE = ["/account", "/checkout", "/wishlist"];
// Endpoints called by third parties (signed separately), exempt from the same-origin check.
const CROSS_ORIGIN_OK = ["/api/payments/webhook", "/api/cron/"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // CSRF defence: state-changing API calls must come from our own pages.
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(req.method) && !CROSS_ORIGIN_OK.some((p) => pathname.startsWith(p))) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (!origin || new URL(origin).host !== host) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  // Admin area: everything except the login / reset pages needs a valid admin session.
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && !ADMIN_PUBLIC.some((p) => pathname.startsWith(p))) {
    const session = await verifySession(req.cookies.get(ADMIN_COOKIE)?.value, "admin");
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }
  if (pathname.startsWith("/api/admin/")) {
    const session = await verifySession(req.cookies.get(ADMIN_COOKIE)?.value, "admin");
    if (!session) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }

  // Customer-only pages.
  if (CUSTOMER_PRIVATE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const session = await verifySession(req.cookies.get(CUSTOMER_COOKIE)?.value, "customer");
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
      return NextResponse.redirect(url);
    }
  }

  const res = NextResponse.next();
  if (pathname.startsWith("/admin")) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/admin/:path*", "/admin", "/account/:path*", "/account", "/checkout/:path*", "/checkout", "/wishlist", "/api/:path*"],
};
