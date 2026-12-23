import { expireStaleOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

/**
 * Releases stock held by unpaid online orders. Schedule it every 15 minutes
 * (vercel.json cron, cron-job.org, etc.) with header:  Authorization: Bearer <CRON_SECRET>
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  const expired = await expireStaleOrders();
  return Response.json({ expired });
}
