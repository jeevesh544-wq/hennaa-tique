"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { payWithRazorpay, type RazorpayLaunch } from "@/lib/razorpay-client";
import { useBrand } from "@/components/brand/BrandProvider";
import { useCart } from "@/store/cart";

export function RetryPaymentButton({ orderNumber }: { orderNumber: string }) {
  const brand = useBrand();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  const clear = useCart((s) => s.clear);
  return (
    <div>
      <button
        className="btn-rose"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMsg(null);
          try {
            const r = await api<{ razorpay: RazorpayLaunch }>(`/api/orders/${orderNumber}/pay`, { method: "POST", body: {} });
            const outcome = await payWithRazorpay(r.razorpay, (m) => setMsg(m), brand.logoUrl);
            if (outcome === "paid") clear();
            router.refresh();
          } catch (e) {
            setMsg((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Opening payment…" : "Complete payment"}
      </button>
      {msg && <p className="mt-2 text-sm text-red-600">{msg}</p>}
    </div>
  );
}

export function CancelOrderButton({ orderNumber }: { orderNumber: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div>
      <button
        className="btn-outline border-red-200 text-red-700 hover:border-red-400 hover:bg-red-50"
        disabled={busy}
        onClick={async () => {
          const reason = window.prompt("Cancel this order? Tell us why (optional):");
          if (reason === null) return;
          setBusy(true);
          try {
            await api(`/api/orders/${orderNumber}/cancel`, { body: { reason } });
            router.refresh();
          } catch (e) {
            setMsg((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Cancelling…" : "Cancel order"}
      </button>
      {msg && <p className="mt-2 text-sm text-red-600">{msg}</p>}
    </div>
  );
}

/** Re-checks the order every few seconds while a payment is being confirmed (e.g. by webhook). */
export function AutoRefresh({ seconds = 5, maxTimes = 12 }: { seconds?: number; maxTimes?: number }) {
  const router = useRouter();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= maxTimes) return;
    const t = setTimeout(() => {
      router.refresh();
      setN((x) => x + 1);
    }, seconds * 1000);
    return () => clearTimeout(t);
  }, [n, maxTimes, seconds, router]);
  return null;
}
