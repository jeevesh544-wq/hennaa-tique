"use client";
import { useState } from "react";
import { Tag, X } from "lucide-react";
import { formatMoney } from "@/lib/format";
import type { Quote } from "@/lib/pricing";

export function SummaryRows({ quote }: { quote: Quote }) {
  const freeGap = quote.freeShippingThreshold - (quote.subtotal - quote.discount);
  return (
    <dl className="space-y-3 text-sm">
      <Row label={`Items (${quote.itemCount})`} value={formatMoney(quote.mrpTotal)} />
      {quote.productSavings > 0 && <Row label="Product discount" value={`− ${formatMoney(quote.productSavings)}`} tone="green" />}
      <Row label="Subtotal" value={formatMoney(quote.subtotal)} />
      {quote.coupon && <Row label={`Coupon (${quote.coupon.code})`} value={`− ${formatMoney(quote.discount)}`} tone="green" />}
      <Row label="Delivery" value={quote.shippingFee === 0 ? "FREE" : formatMoney(quote.shippingFee)} tone={quote.shippingFee === 0 ? "green" : undefined} />
      {quote.codFee > 0 && <Row label="Cash on Delivery fee" value={formatMoney(quote.codFee)} />}
      <div className="h-px bg-brown/10" />
      <div className="flex items-baseline justify-between">
        <dt className="font-display text-lg text-brown">Total payable</dt>
        <dd className="font-display text-2xl text-brown">{formatMoney(quote.total)}</dd>
      </div>
      {quote.productSavings + quote.discount > 0 && (
        <p className="rounded-xl bg-forest/10 px-3 py-2 text-center text-xs font-medium text-forest">You save {formatMoney(quote.productSavings + quote.discount)} on this order ✦</p>
      )}
      {quote.shippingFee > 0 && freeGap > 0 && freeGap < quote.freeShippingThreshold && (
        <p className="text-center text-xs text-charcoal-400">Add {formatMoney(freeGap)} more for free delivery in India.</p>
      )}
    </dl>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "green" }) {
  return (
    <div className="flex justify-between">
      <dt className="text-charcoal-400">{label}</dt>
      <dd className={tone === "green" ? "font-medium text-forest" : "text-charcoal"}>{value}</dd>
    </div>
  );
}

export function CouponBox({ code, applied, error, onApply }: { code: string; applied: boolean; error: string | null; onApply: (code: string) => void }) {
  const [value, setValue] = useState(code);
  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-dashed border-forest/40 bg-forest/5 px-4 py-3 text-sm">
        <span className="flex items-center gap-2 font-medium text-forest">
          <Tag size={16} /> {code} applied
        </span>
        <button onClick={() => (setValue(""), onApply(""))} className="text-charcoal-400 hover:text-red-600" aria-label="Remove coupon">
          <X size={16} />
        </button>
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApply(value.trim().toUpperCase());
      }}
    >
      <label className="label" htmlFor="coupon">Coupon code</label>
      <div className="flex gap-2">
        <input id="coupon" value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. WELCOME10" className="input py-2.5 uppercase" />
        <button className="btn-outline px-5 py-2.5">Apply</button>
      </div>
      {error && code && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </form>
  );
}
