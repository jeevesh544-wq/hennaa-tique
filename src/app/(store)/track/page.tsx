"use client";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatDate, formatMoney, ORDER_STATUS_LABEL } from "@/lib/format";
import { OrderTimeline } from "@/components/order/OrderTimeline";
import { PageHero } from "@/components/ui";
import { useSession } from "@/store/session";

type Tracked = {
  cod?: boolean;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
  total: number;
  courier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  city: string;
  items: { name: string; variantName: string | null; quantity: number; image: string | null }[];
  events: { status: string; note: string | null; createdAt: string }[];
};

function TrackInner() {
  const params = useSearchParams();
  const user = useSession((s) => s.user);
  const [orderNumber, setOrderNumber] = useState(params.get("order") ?? "");
  const [email, setEmail] = useState("");
  const [data, setData] = useState<Tracked | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && !email) setEmail(user.email);
  }, [user, email]);

  return (
    <div className="container-lux max-w-4xl py-12">
      <form
        className="card grid gap-4 p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          try {
            setData(await api<Tracked>("/api/track", { body: { orderNumber, email } }));
          } catch (err) {
            setData(null);
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div>
          <label className="label" htmlFor="ord">Order number</label>
          <input id="ord" className="input uppercase" placeholder="HT261212-XXXXXX" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="em">Email used at checkout</label>
          <input id="em" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <button className="btn-primary" disabled={busy}>
          <PackageSearch size={16} /> {busy ? "Finding…" : "Track"}
        </button>
      </form>
      {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}

      {data && (
        <div className="mt-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Order {data.orderNumber}</p>
              <h2 className="mt-1 text-3xl">{ORDER_STATUS_LABEL[data.status]}</h2>
              <p className="text-sm text-charcoal-400">
                Placed {formatDate(data.createdAt)} · {formatMoney(data.total)} · Delivering to {data.city}
              </p>
            </div>
            {data.trackingNumber && (
              <p className="text-sm">
                {data.courier} · <b>{data.trackingNumber}</b>{" "}
                {data.trackingUrl && (
                  <a className="text-brown underline decoration-gold underline-offset-4" href={data.trackingUrl} target="_blank" rel="noopener noreferrer">
                    Courier tracking
                  </a>
                )}
              </p>
            )}
          </div>
          <div className="card p-6">
            <OrderTimeline status={data.status} cod={data.cod} events={data.events} />
          </div>
          <div className="card divide-y divide-brown/10">
            {data.items.map((i, idx) => (
              <div key={idx} className="flex items-center gap-4 p-4 text-sm">
                <span className="relative h-14 w-14 overflow-hidden rounded-xl bg-cream">{i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}</span>
                <span className="flex-1">
                  {i.name} {i.variantName && <span className="text-charcoal-400">({i.variantName})</span>}
                </span>
                <span>× {i.quantity}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackPage() {
  return (
    <>
      <PageHero eyebrow="Order tracking" title="Track your order" subtitle="Enter your order number and email to see live status updates." />
      <Suspense>
        <TrackInner />
      </Suspense>
    </>
  );
}
