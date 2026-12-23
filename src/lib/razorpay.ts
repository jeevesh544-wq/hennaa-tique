import crypto from "node:crypto";
import Razorpay from "razorpay";
import { HttpError } from "./http";

let client: Razorpay | null = null;

export function razorpayConfigured() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function getRazorpay() {
  if (!razorpayConfigured()) {
    throw new HttpError(503, "Online payments are not configured yet. Please choose Cash on Delivery or contact us.");
  }
  client ??= new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
  return client;
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Verifies the signature Razorpay Checkout returns to the browser after a payment. */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return safeEqual(expected, signature);
}

/** Verifies the X-Razorpay-Signature header of a webhook against the raw request body. */
export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

/** Maps the customer's choice at checkout to Razorpay Checkout's preferred method. */
export function razorpayMethodFor(choice: string): string | undefined {
  switch (choice) {
    case "upi":
    case "gpay":
    case "phonepe":
      return "upi";
    case "credit_card":
    case "debit_card":
      return "card";
    case "netbanking":
      return "netbanking";
    default:
      return undefined;
  }
}
