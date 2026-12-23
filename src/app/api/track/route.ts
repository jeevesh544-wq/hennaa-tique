import { z } from "zod";
import { prisma } from "@/lib/db";
import { clientIp, HttpError, json, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ orderNumber: z.string().trim().toUpperCase().max(40), email: z.string().trim().toLowerCase().email() });

/** Public order lookup: order number + the email used at checkout. */
export const POST = route(async (req) => {
  rateLimit(`track:${clientIp(req)}`, 20, 10 * 60 * 1000);
  const { orderNumber, email } = schema.parse(await req.json());
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, events: { orderBy: { createdAt: "asc" } } },
  });
  if (!order || order.email.toLowerCase() !== email) throw new HttpError(404, "We couldn't find an order with those details.");
  return json({
    orderNumber: order.orderNumber,
    status: order.status,
    cod: order.paymentMethod === "COD",
    paymentStatus: order.paymentStatus,
    createdAt: order.createdAt,
    total: order.total,
    courier: order.courier,
    trackingNumber: order.trackingNumber,
    trackingUrl: order.trackingUrl,
    city: order.shipCity,
    items: order.items.map((i) => ({ name: i.name, variantName: i.variantName, quantity: i.quantity, image: i.image })),
    events: order.events.map((e) => ({ status: e.status, note: e.note, createdAt: e.createdAt })),
  });
});
