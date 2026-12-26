"use client";
import { api } from "./api-client";

export type RazorpayLaunch = {
  key: string;
  orderId: string;
  amount: number;
  currency: string;
  method?: string;
  prefill: { name: string; email: string; contact: string };
};

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayFailure = { error: { code: string; description: string; metadata: { order_id: string; payment_id: string } } };
type RazorpayInstance = { open: () => void; on: (event: "payment.failed", cb: (r: RazorpayFailure) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection and try again."));
    document.body.appendChild(s);
  });
}

/**
 * Opens Razorpay Checkout (UPI, Google Pay, PhonePe, cards, net banking).
 * Resolves "paid" only after our server has verified the signature with Razorpay;
 * resolves "dismissed" if the customer closes the window.
 */
export async function payWithRazorpay(launch: RazorpayLaunch, onFailedAttempt?: (msg: string) => void, logoUrl?: string | null): Promise<"paid" | "dismissed"> {
  await loadScript();
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: launch.key,
      amount: launch.amount,
      currency: launch.currency,
      order_id: launch.orderId,
      name: "Hennaa Tique",
      description: "Henna & Press-On Nails",
      ...(logoUrl ? { image: /^https?:/.test(logoUrl) ? logoUrl : `${window.location.origin}${logoUrl}` } : {}),
      prefill: { ...launch.prefill, ...(launch.method ? { method: launch.method } : {}) },
      theme: { color: "#7A1452" },
      retry: { enabled: true, max_count: 3 },
      modal: { ondismiss: () => resolve("dismissed"), confirm_close: true },
      handler: async (resp: RazorpayResponse) => {
        try {
          await api("/api/payments/verify", { body: resp });
          resolve("paid");
        } catch (e) {
          reject(e);
        }
      },
    });
    rzp.on("payment.failed", (r) => {
      api("/api/payments/failed", {
        body: { razorpay_order_id: r.error.metadata?.order_id ?? launch.orderId, razorpay_payment_id: r.error.metadata?.payment_id ?? null, code: r.error.code, description: r.error.description },
      }).catch(() => undefined);
      onFailedAttempt?.(r.error.description || "Payment failed. You can try again.");
    });
    rzp.open();
  });
}
