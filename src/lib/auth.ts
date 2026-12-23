import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import type { AdminRole } from "@prisma/client";
import { prisma } from "./db";
import { ADMIN_COOKIE, CUSTOMER_COOKIE, SESSION_TTL, SessionKind, signSession, verifySession } from "./jwt";
import { HttpError } from "./http";

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

/** Fingerprint of the password hash: changing the password invalidates every existing session. */
export const passwordVersion = (hash: string) => crypto.createHash("sha256").update(hash).digest("hex").slice(0, 16);

// A dummy hash so login timing is the same whether or not the account exists.
let DUMMY_HASH: string | undefined;
export async function verifyPasswordConstantTime(pw: string, hash: string | undefined) {
  DUMMY_HASH ??= await bcrypt.hash("not-a-real-password", 12);
  const ok = await bcrypt.compare(pw, hash ?? DUMMY_HASH);
  return !!hash && ok;
}

const cookieName = (kind: SessionKind) => (kind === "admin" ? ADMIN_COOKIE : CUSTOMER_COOKIE);

export async function startSession(kind: SessionKind, id: string, passwordHash: string, role?: string) {
  const token = await signSession({ sub: id, kind, pv: passwordVersion(passwordHash), role });
  const jar = await cookies();
  jar.set(cookieName(kind), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: kind === "admin" ? "strict" : "lax",
    path: "/",
    maxAge: SESSION_TTL[kind],
  });
}

export async function endSession(kind: SessionKind) {
  const jar = await cookies();
  jar.delete(cookieName(kind));
}

// ── Customers ────────────────────────────────────────────────────────

export const getCurrentUser = cache(async () => {
  const jar = await cookies();
  const session = await verifySession(jar.get(CUSTOMER_COOKIE)?.value, "customer");
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, name: true, phone: true, isBlocked: true, passwordHash: true, createdAt: true },
  });
  if (!user || user.isBlocked || passwordVersion(user.passwordHash) !== session.pv) return null;
  const { passwordHash: _omit, ...safe } = user;
  return safe;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** For API routes: throws 401 when not signed in. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Please sign in to continue.");
  return user;
}

/** For pages: redirects to login when not signed in. */
export async function requireUserPage(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// ── Admins ───────────────────────────────────────────────────────────

const ROLE_RANK: Record<AdminRole, number> = { STAFF: 1, MANAGER: 2, OWNER: 3 };

export const getCurrentAdmin = cache(async () => {
  const jar = await cookies();
  const session = await verifySession(jar.get(ADMIN_COOKIE)?.value, "admin");
  if (!session) return null;
  const admin = await prisma.admin.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, username: true, name: true, role: true, isActive: true, passwordHash: true },
  });
  if (!admin || !admin.isActive || passwordVersion(admin.passwordHash) !== session.pv) return null;
  const { passwordHash: _omit, ...safe } = admin;
  return safe;
});

export type CurrentAdmin = NonNullable<Awaited<ReturnType<typeof getCurrentAdmin>>>;

export function hasRole(admin: { role: AdminRole }, min: AdminRole) {
  return ROLE_RANK[admin.role] >= ROLE_RANK[min];
}

/** For API routes and server actions: every admin mutation must call this. */
export async function requireAdmin(min: AdminRole = "STAFF") {
  const admin = await getCurrentAdmin();
  if (!admin) throw new HttpError(401, "Admin sign-in required.");
  if (!hasRole(admin, min)) throw new HttpError(403, "You do not have permission to do this.");
  return admin;
}

/** For admin pages. */
export async function requireAdminPage(min: AdminRole = "STAFF") {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (!hasRole(admin, min)) redirect("/admin?denied=1");
  return admin;
}

// ── Password reset tokens ────────────────────────────────────────────

export function newResetToken() {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, tokenHash, expiresAt: new Date(Date.now() + 60 * 60 * 1000) };
}

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
