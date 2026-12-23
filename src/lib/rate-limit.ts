import { HttpError } from "./http";

// Simple fixed-window limiter. It is per server instance; on multi-instance hosting
// put Upstash Redis or your host's WAF rate limiting in front for stronger guarantees.
const buckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 10_000) {
      for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    }
    return;
  }
  b.count++;
  if (b.count > limit) {
    const mins = Math.ceil((b.reset - now) / 60000);
    throw new HttpError(429, `Too many attempts. Please try again in ${mins} minute${mins > 1 ? "s" : ""}.`);
  }
}
