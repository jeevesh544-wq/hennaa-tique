"use client";
import { motion } from "framer-motion";
import { Check, Package, Truck, Home, CreditCard, ClipboardCheck, Bike, XCircle } from "lucide-react";
import clsx from "clsx";
import { formatDate, ORDER_STATUS_LABEL, TRACKING_STEPS } from "@/lib/format";

const ICONS = [ClipboardCheck, CreditCard, Package, Truck, Bike, Home];

export function OrderTimeline({ status, events, cod = false }: { status: string; cod?: boolean; events: { status: string; note: string | null; createdAt: string | Date }[] }) {
  if (status === "CANCELLED" || status === "REFUNDED") {
    const ev = [...events].reverse().find((e) => e.status === status);
    return (
      <div className="flex items-center gap-4 rounded-2xl bg-red-50 p-5 text-red-700">
        <XCircle size={28} />
        <div>
          <p className="font-display text-lg">{ORDER_STATUS_LABEL[status]}</p>
          {ev && <p className="text-sm">{ev.note} · {formatDate(ev.createdAt, true)}</p>}
        </div>
      </div>
    );
  }
  // COD orders skip "Payment Confirmed" until delivery, so treat it as passed once processing starts.
  const reached = status === "PENDING_PAYMENT" ? -1 : TRACKING_STEPS.indexOf(status as (typeof TRACKING_STEPS)[number]);
  const at = (s: string) => events.find((e) => e.status === s);
  const pct = Math.max(0, reached) / (TRACKING_STEPS.length - 1);

  return (
    <div className="relative">
      <div className="absolute left-5 top-5 h-[calc(100%-2.5rem)] w-0.5 bg-cream-200 sm:left-[8.33%] sm:right-[8.33%] sm:top-5 sm:h-0.5 sm:w-auto" aria-hidden />
      <div className="absolute left-5 top-5 w-0.5 bg-gold transition-all duration-1000 sm:hidden" style={{ height: `calc(${pct} * (100% - 2.5rem))` }} aria-hidden />
      <div className="absolute top-5 hidden h-0.5 bg-gold transition-all duration-1000 sm:block" style={{ left: "8.33%", width: `calc(${pct} * 83.33%)` }} aria-hidden />
      <ol className="relative grid gap-6 sm:grid-cols-6 sm:gap-2">
      {TRACKING_STEPS.map((s, i) => {
        const done = i <= reached;
        const Icon = ICONS[i];
        const ev = at(s);
        return (
          <li key={s} className="relative z-10 flex items-start gap-4 sm:flex-col sm:items-center sm:text-center">
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.12 }}
              className={clsx("grid h-10 w-10 shrink-0 place-items-center rounded-full ring-4 ring-ivory", done ? "bg-gold text-brown-900" : "bg-cream text-charcoal-300", i === reached && "shadow-glow")}
            >
              {done && i < reached ? <Check size={18} /> : <Icon size={18} />}
            </motion.span>
            <div>
              <p className={clsx("text-sm font-medium", done ? "text-brown" : "text-charcoal-300")}>{cod && s === "PAYMENT_CONFIRMED" ? "Order Confirmed" : ORDER_STATUS_LABEL[s]}</p>
              {ev && <p className="text-xs text-charcoal-400">{formatDate(ev.createdAt, true)}</p>}
              {ev?.note && <p className="text-xs text-charcoal-400">{ev.note}</p>}
            </div>
          </li>
        );
      })}
      </ol>
    </div>
  );
}
