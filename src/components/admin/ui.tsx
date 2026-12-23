import Link from "next/link";
import clsx from "clsx";

export function AdminTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-charcoal-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children, className, action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={clsx("rounded-2xl border border-brown/10 bg-white p-5 shadow-sm", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-xl text-brown">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, tone = "brown", href }: { label: string; value: string | number; hint?: string; tone?: "brown" | "gold" | "green" | "red"; href?: string }) {
  const tones = { brown: "text-brown", gold: "text-gold-700", green: "text-forest", red: "text-red-600" };
  const body = (
    <div className="rounded-2xl border border-brown/10 bg-white p-5 shadow-sm transition hover:shadow-md">
      <p className="text-xs uppercase tracking-widest text-charcoal-400">{label}</p>
      <p className={clsx("mt-2 font-display text-3xl", tones[tone])}>{value}</p>
      {hint && <p className="mt-1 text-xs text-charcoal-400">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-brown/10 bg-white shadow-sm">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-cream/60 text-xs uppercase tracking-wider text-charcoal-400">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-brown/5">{children}</tbody>
      </table>
    </div>
  );
}

export function Pager({ page, pages, base }: { page: number; pages: number; base: string }) {
  if (pages <= 1) return null;
  const href = (p: number) => `${base}${base.includes("?") ? "&" : "?"}page=${p}`;
  return (
    <div className="mt-4 flex items-center justify-end gap-2 text-sm">
      {page > 1 && <Link className="btn-outline px-3 py-1.5" href={href(page - 1)}>← Prev</Link>}
      <span className="text-charcoal-400">
        Page {page} of {pages}
      </span>
      {page < pages && <Link className="btn-outline px-3 py-1.5" href={href(page + 1)}>Next →</Link>}
    </div>
  );
}
