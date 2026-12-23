import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { HttpError, json, route } from "@/lib/http";
import { cancelOrder } from "@/lib/orders";

type Ctx = { params: Promise<{ orderNumber: string }> };
const schema = z.object({ reason: z.string().trim().max(300).optional() });

export const POST = route<Ctx>(async (req, { params }) => {
  const user = await requireUser();
  const { orderNumber } = await params;
  const { reason } = schema.parse(await req.json().catch(() => ({})));
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order || order.userId !== user.id) throw new HttpError(404, "Order not found.");
  const updated = await cancelOrder(order.id, { by: "customer", reason: reason ? `Cancelled by customer: ${reason}` : "Cancelled by customer" });
  return json({ ok: true, status: updated.status, paymentStatus: updated.paymentStatus });
});
