import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { clientIp, json, route } from "@/lib/http";
import { createOrder } from "@/lib/orders";
import { razorpayMethodFor } from "@/lib/razorpay";
import { rateLimit } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validation";

export const POST = route(async (req) => {
  const user = await requireUser();
  rateLimit(`checkout:${user.id}`, 10, 10 * 60 * 1000);
  rateLimit(`checkout-ip:${clientIp(req)}`, 30, 10 * 60 * 1000);
  const input = checkoutSchema.parse(await req.json());

  if (input.saveAddress) {
    const a = input.address;
    const dup = await prisma.address.findFirst({ where: { userId: user.id, line1: a.line1, postalCode: a.postalCode } });
    if (!dup) {
      const count = await prisma.address.count({ where: { userId: user.id } });
      if (count < 10) {
        await prisma.address.create({
          data: { userId: user.id, label: a.label || "Home", fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 || null, city: a.city, state: a.state, country: a.country, postalCode: a.postalCode, isDefault: count === 0 },
        });
      }
    }
  }

  const { order, razorpay } = await createOrder(user, input);

  if (!razorpay) {
    return json({ orderNumber: order.orderNumber, paymentMethod: "COD" }, 201);
  }
  return json(
    {
      orderNumber: order.orderNumber,
      paymentMethod: "RAZORPAY",
      razorpay: {
        key: process.env.RAZORPAY_KEY_ID, // publishable key id only; the secret never leaves the server
        orderId: razorpay.orderId,
        amount: razorpay.amount,
        currency: razorpay.currency,
        method: razorpayMethodFor(input.paymentChoice),
        prefill: { name: input.address.fullName, email: input.email, contact: input.address.phone },
      },
    },
    201,
  );
});
