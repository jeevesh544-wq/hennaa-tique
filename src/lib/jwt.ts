// Edge-safe JWT helpers (used by middleware and server code). No database access here.
import { SignJWT, jwtVerify } from "jose";

export const CUSTOMER_COOKIE = "ht_session";
export const ADMIN_COOKIE = "ht_admin";

export type SessionKind = "customer" | "admin";
export type SessionPayload = { sub: string; kind: SessionKind; pv: string; role?: string };

const encoder = new TextEncoder();

function secretFor(kind: SessionKind) {
  const s = kind === "admin" ? process.env.ADMIN_AUTH_SECRET : process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    throw new Error(`${kind === "admin" ? "ADMIN_AUTH_SECRET" : "AUTH_SECRET"} must be set to at least 32 characters.`);
  }
  return encoder.encode(s);
}

export const SESSION_TTL: Record<SessionKind, number> = {
  customer: 60 * 60 * 24 * 30, // 30 days
  admin: 60 * 60 * 8, // 8 hours
};

export async function signSession(payload: SessionPayload) {
  return new SignJWT({ kind: payload.kind, pv: payload.pv, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setAudience(payload.kind)
    .setIssuer("hennaatique")
    .setExpirationTime(`${SESSION_TTL[payload.kind]}s`)
    .sign(secretFor(payload.kind));
}

export async function verifySession(token: string | undefined, kind: SessionKind): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretFor(kind), { audience: kind, issuer: "hennaatique" });
    if (payload.kind !== kind || !payload.sub) return null;
    return { sub: payload.sub, kind, pv: String(payload.pv ?? ""), role: payload.role as string | undefined };
  } catch {
    return null;
  }
}
