import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { clientIp, json, route } from "@/lib/http";
import { quoteCart } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { cartSchema } from "@/lib/validation";

const schema = z.object({
  items: cartSchema,
  couponCode: z.string().trim().max(40).optional().nullable(),
  country: z.string().trim().max(80).optional().nullable(),
  cod: z.boolean().optional(),
});

/** Returns authoritative prices, stock, discounts, delivery and totals for a cart. */
export const POST = route(async (req) => {
  rateLimit(`quote:${clientIp(req)}`, 120, 60 * 1000);
  const body = schema.parse(await req.json());
  const user = await getCurrentUser();
  const quote = await quoteCart({ ...body, userId: user?.id });
  return json(quote);
});
