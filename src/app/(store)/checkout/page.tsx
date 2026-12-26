"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Landmark, Lock, MapPin, Plus, Smartphone, Wallet, Banknote } from "lucide-react";
import clsx from "clsx";
import { lineKey, toLines, useCart } from "@/store/cart";
import { NailDesignBadge } from "@/components/product/NailDesignBadge";
import { useSession } from "@/store/session";
import { useQuote } from "@/components/cart/useQuote";
import { CouponBox, SummaryRows } from "@/components/cart/OrderSummary";
import { EmptyState, PageHero } from "@/components/ui";
import { api } from "@/lib/api-client";
import { payWithRazorpay, type RazorpayLaunch } from "@/lib/razorpay-client";
import { useBrand } from "@/components/brand/BrandProvider";
import { formatMoney } from "@/lib/format";

type Address = { id: string; label: string; fullName: string; phone: string; line1: string; line2: string | null; city: string; state: string; country: string; postalCode: string; isDefault: boolean };
type Choice = "upi" | "gpay" | "phonepe" | "credit_card" | "debit_card" | "netbanking" | "cod";

const PAYMENT_OPTIONS: { key: Choice; label: string; hint: string; icon: typeof CreditCard }[] = [
  { key: "upi", label: "UPI", hint: "Any UPI app or ID", icon: Smartphone },
  { key: "gpay", label: "Google Pay", hint: "Pay with GPay UPI", icon: Wallet },
  { key: "phonepe", label: "PhonePe", hint: "Pay with PhonePe UPI", icon: Wallet },
  { key: "credit_card", label: "Credit Card", hint: "Visa, Mastercard, RuPay, Amex", icon: CreditCard },
  { key: "debit_card", label: "Debit Card", hint: "All major Indian banks", icon: CreditCard },
  { key: "netbanking", label: "Net Banking", hint: "50+ banks supported", icon: Landmark },
  { key: "cod", label: "Cash on Delivery", hint: "Pay when your order arrives", icon: Banknote },
];

const EMPTY = { label: "Home", fullName: "", phone: "", line1: "", line2: "", city: "", state: "", country: "India", postalCode: "" };

export default function CheckoutPage() {
  const brand = useBrand();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const { items, couponCode, setCoupon, clear } = useCart();
  const { user, loaded, load } = useSession();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selected, setSelected] = useState<string | "new">("new");
  const [form, setForm] = useState(EMPTY);
  const [email, setEmail] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);
  const [notes, setNotes] = useState("");
  const [choice, setChoice] = useState<Choice>("upi");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addr = selected === "new" ? form : addresses.find((a) => a.id === selected) ?? form;
  const { quote, loading } = useQuote({ country: addr.country, cod: choice === "cod" });

  useEffect(() => {
    setMounted(true);
    if (!loaded) load();
    api<{ addresses: Address[] }>("/api/account/addresses")
      .then((r) => {
        setAddresses(r.addresses);
        const def = r.addresses.find((a) => a.isDefault) ?? r.addresses[0];
        if (def) setSelected(def.id);
      })
      .catch(() => undefined);
  }, [loaded, load]);

  useEffect(() => {
    if (user && !email) setEmail(user.email);
  }, [user, email]);

  useEffect(() => {
    if (choice === "cod" && quote && !quote.codAvailable) setChoice("upi");
  }, [choice, quote]);

  if (!mounted) return <PageHero title="Checkout" />;
  if (items.length === 0 && !busy) {
    return (
      <>
        <PageHero title="Checkout" />
        <div className="container-lux py-12">
          <EmptyState title="Your bag is empty" action={<Link href="/shop" className="btn-primary">Continue shopping</Link>} />
        </div>
      </>
    );
  }

  const placeOrder = async () => {
    setError(null);
    setBusy(true);
    try {
      const a = addr;
      const res = await api<{ orderNumber: string; paymentMethod: "COD" | "RAZORPAY"; razorpay?: RazorpayLaunch }>("/api/checkout", {
        body: {
          items: toLines(items),
          couponCode: couponCode || undefined,
          paymentChoice: choice,
          email,
          address: { label: a.label, fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 ?? "", city: a.city, state: a.state, country: a.country, postalCode: a.postalCode },
          saveAddress: selected === "new" && saveAddress,
          notes: notes || undefined,
        },
      });
      if (res.paymentMethod === "COD" || !res.razorpay) {
        clear();
        router.push(`/order/confirmation/${res.orderNumber}`);
        return;
      }
      const outcome = await payWithRazorpay(res.razorpay, (msg) => setError(msg), brand.logoUrl);
      if (outcome === "paid") clear();
      router.push(`/order/confirmation/${res.orderNumber}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const valid = email && addr.fullName && addr.phone && addr.line1 && addr.city && addr.state && addr.country && addr.postalCode && quote && quote.lines.length > 0 && quote.issues.length === 0;

  return (
    <>
      <PageHero eyebrow="Secure checkout" title="Checkout" />
      <div className="container-lux grid gap-10 py-12 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          {/* Contact */}
          <section className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-2xl"><span className="grid h-8 w-8 place-items-center rounded-full bg-plum text-sm text-ivory">1</span> Contact</h2>
            <label className="label" htmlFor="email">Email address</label>
            <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <p className="mt-2 text-xs text-charcoal-400">Order updates are sent here and by SMS to your mobile number.</p>
          </section>

          {/* Address */}
          <section className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-2xl"><span className="grid h-8 w-8 place-items-center rounded-full bg-plum text-sm text-ivory">2</span> Delivery address</h2>
            {addresses.length > 0 && (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelected(a.id)}
                    className={clsx("rounded-2xl border p-4 text-left text-sm transition", selected === a.id ? "border-rose bg-rose/5 ring-2 ring-rose/30" : "border-plum/15 hover:border-rose/60")}
                  >
                    <span className="mb-1 flex items-center gap-2 font-medium text-plum"><MapPin size={14} /> {a.label}{a.isDefault && <span className="text-[10px] uppercase text-rose-700">Default</span>}</span>
                    <span className="block text-charcoal-400">{a.fullName}, {a.phone}</span>
                    <span className="block text-charcoal-400">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.postalCode}, {a.country}</span>
                  </button>
                ))}
                <button type="button" onClick={() => setSelected("new")} className={clsx("flex items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-sm transition", selected === "new" ? "border-rose bg-rose/5 text-plum" : "border-plum/25 text-charcoal-400 hover:border-rose")}>
                  <Plus size={16} /> New address
                </button>
              </div>
            )}
            {selected === "new" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" value={form.fullName} onChange={(v) => setForm({ ...form, fullName: v })} autoComplete="name" />
                <Field label="Mobile number" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} type="tel" autoComplete="tel" />
                <Field className="sm:col-span-2" label="Address (house no., street, area)" value={form.line1} onChange={(v) => setForm({ ...form, line1: v })} autoComplete="address-line1" />
                <Field className="sm:col-span-2" label="Landmark / apartment (optional)" value={form.line2} onChange={(v) => setForm({ ...form, line2: v })} required={false} autoComplete="address-line2" />
                <Field label="City" value={form.city} onChange={(v) => setForm({ ...form, city: v })} autoComplete="address-level2" />
                <Field label="State" value={form.state} onChange={(v) => setForm({ ...form, state: v })} autoComplete="address-level1" />
                <Field label="Country" value={form.country} onChange={(v) => setForm({ ...form, country: v })} autoComplete="country-name" />
                <Field label="Postal code" value={form.postalCode} onChange={(v) => setForm({ ...form, postalCode: v })} autoComplete="postal-code" />
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="accent-plum" /> Save this address to my account
                </label>
              </div>
            )}
            <div className="mt-4">
              <label className="label" htmlFor="notes">Order notes (optional)</label>
              <textarea id="notes" className="input min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="e.g. custom nail sizes, gift message, delivery instructions" />
            </div>
          </section>

          {/* Payment */}
          <section className="card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-2xl"><span className="grid h-8 w-8 place-items-center rounded-full bg-plum text-sm text-ivory">3</span> Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {PAYMENT_OPTIONS.filter((o) => o.key !== "cod" || quote?.codAvailable).map((o) => (
                <label key={o.key} className={clsx("flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition", choice === o.key ? "border-rose bg-rose/5 ring-2 ring-rose/30" : "border-plum/15 hover:border-rose/60")}>
                  <input type="radio" name="payment" value={o.key} checked={choice === o.key} onChange={() => setChoice(o.key)} className="accent-plum" />
                  <o.icon size={20} className="text-rose-700" />
                  <span>
                    <span className="block text-sm font-medium text-plum">{o.label}</span>
                    <span className="text-xs text-charcoal-400">{o.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-charcoal-400">
              <Lock size={14} className="text-forest" /> Online payments are processed securely by Razorpay. We never see or store your card or UPI details.
            </p>
          </section>
        </div>

        <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-28">
          <h2 className="text-2xl">Your order</h2>
          <ul className="max-h-72 space-y-3 overflow-y-auto pr-1" data-lenis-prevent>
            {items.map((i) => (
              <li key={lineKey(i)} className="flex items-center gap-3 text-sm">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-blush">
                  {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                  <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-plum text-[10px] text-ivory">{i.quantity}</span>
                </span>
                <span className="flex-1">
                  <span className="block text-plum">{i.name}</span>
                  {i.variantName && <span className="text-xs text-charcoal-400">{i.variantName}</span>}
                  {i.customization && <NailDesignBadge images={i.customization.images} />}
                </span>
                <span>{formatMoney(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <CouponBox key={couponCode} code={couponCode} applied={!!quote?.coupon} error={quote?.couponError ?? null} onApply={setCoupon} />
          {quote ? <SummaryRows quote={quote} /> : <div className="h-40 animate-pulse rounded-xl bg-blush" />}
          {quote?.issues.map((m) => (
            <p key={m} className="rounded-xl bg-rose/10 px-3 py-2 text-xs text-rose-700">{m}</p>
          ))}
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <button className="btn-primary w-full py-4" disabled={!valid || busy || loading} onClick={placeOrder}>
            <Lock size={16} />
            {busy ? "Processing…" : choice === "cod" ? `Place order · ${quote ? formatMoney(quote.total) : ""}` : `Pay securely · ${quote ? formatMoney(quote.total) : ""}`}
          </button>
          <p className="text-center text-xs text-charcoal-400">
            By placing your order you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy-policy" className="underline">Privacy Policy</Link>.
          </p>
        </aside>
      </div>
    </>
  );
}

function Field({ label, value, onChange, className, type = "text", required = true, autoComplete }: { label: string; value: string; onChange: (v: string) => void; className?: string; type?: string; required?: boolean; autoComplete?: string }) {
  const id = label.replace(/\W+/g, "-").toLowerCase();
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} type={type} className="input" value={value} onChange={(e) => onChange(e.target.value)} required={required} autoComplete={autoComplete} />
    </div>
  );
}
