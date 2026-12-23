import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import clsx from "clsx";
import { discountPercent, formatMoney } from "@/lib/format";

export function Logo({ size = 64, className }: { size?: number; className?: string }) {
  // The original logo has a white background; multiply blends it naturally into cream/ivory surfaces.
  return (
    <Image
      src="/brand/logo.png"
      alt="Hennaa Tique – Organic Cone"
      width={size}
      height={size}
      priority
      className={clsx("mix-blend-multiply", className)}
    />
  );
}

export function SectionHeading({ eyebrow, title, subtitle, align = "center", action }: { eyebrow?: string; title: string; subtitle?: string; align?: "center" | "left"; action?: React.ReactNode }) {
  return (
    <div className={clsx("mb-10 flex flex-col gap-3", align === "center" ? "items-center text-center" : "items-start sm:flex-row sm:items-end sm:justify-between")}>
      <div className={clsx(align === "center" && "flex flex-col items-center")}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="text-3xl leading-tight sm:text-4xl md:text-5xl">{title}</h2>
        {subtitle && <p className="mt-3 max-w-2xl text-charcoal-400">{subtitle}</p>}
        {align === "center" && <span className="divider-ornament mt-4">✦</span>}
      </div>
      {action}
    </div>
  );
}

export function Stars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} width={size} height={size} className={i <= Math.round(value) ? "fill-gold text-gold" : "text-gold/30"} />
      ))}
      {count != null && <span className="ml-1 text-xs text-charcoal-400">({count})</span>}
    </span>
  );
}

export function Price({ price, mrp, size = "md" }: { price: number; mrp?: number; size?: "md" | "lg" }) {
  const off = mrp ? discountPercent(mrp, price) : 0;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-2">
      <span className={clsx("font-semibold text-brown", size === "lg" ? "text-3xl" : "text-base")}>{formatMoney(price)}</span>
      {off > 0 && (
        <>
          <span className={clsx("text-charcoal-300 line-through", size === "lg" ? "text-lg" : "text-sm")}>{formatMoney(mrp!)}</span>
          <span className={clsx("font-medium text-forest", size === "lg" ? "text-base" : "text-xs")}>{off}% off</span>
        </>
      )}
    </span>
  );
}

export function Badge({ children, tone = "gold" }: { children: React.ReactNode; tone?: "gold" | "green" | "brown" | "red" | "grey" }) {
  const tones = {
    gold: "bg-gold/15 text-gold-700 ring-gold/30",
    green: "bg-forest/10 text-forest ring-forest/20",
    brown: "bg-brown text-ivory ring-brown",
    red: "bg-red-50 text-red-700 ring-red-200",
    grey: "bg-charcoal/5 text-charcoal-400 ring-charcoal/10",
  };
  return <span className={clsx("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ring-1", tones[tone])}>{children}</span>;
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-xs text-charcoal-400">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-2">
            {it.href ? (
              <Link href={it.href} className="hover:text-brown">
                {it.label}
              </Link>
            ) : (
              <span className="text-brown">{it.label}</span>
            )}
            {i < items.length - 1 && <span className="text-gold">/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <section className="relative overflow-hidden bg-cream bg-mehndi">
      <div className="absolute inset-0 bg-gradient-to-b from-cream/40 to-cream" />
      <div className="container-lux relative py-16 text-center md:py-20">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="text-4xl md:text-5xl">{title}</h1>
        {subtitle && <p className="mx-auto mt-4 max-w-2xl text-charcoal-400">{subtitle}</p>}
        <span className="divider-ornament mt-5">✦</span>
      </div>
    </section>
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center px-8 py-14 text-center">
      <span className="mb-4 text-4xl text-gold">✦</span>
      <h2 className="text-2xl">{title}</h2>
      {text && <p className="mt-2 text-sm text-charcoal-400">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
