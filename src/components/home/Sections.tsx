"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Copy, Check, Instagram, Quote } from "lucide-react";
import { Reveal, Tilt } from "@/components/motion";
import { Stars } from "@/components/ui";

export function CollectionCards({ henna, nails }: { henna: { count: number }; nails: { count: number } }) {
  const cards = [
    { href: "/collections/henna", title: "Henna Collection", text: "Hand-rolled organic cones, bridal sets, powders & kits.", image: "/products/cat-henna.svg", count: henna.count, tone: "from-brown/80" },
    { href: "/collections/press-on-nails", title: "Press-On Nails", text: "Salon-finish, reusable sets from everyday nudes to bridal pearls.", image: "/products/cat-nails.svg", count: nails.count, tone: "from-forest/80" },
  ];
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {cards.map((c, i) => (
        <Reveal key={c.href} delay={i * 0.15}>
          <Tilt max={6}>
            <Link href={c.href} className="group relative block aspect-[4/3] overflow-hidden rounded-[2rem] shadow-luxe">
              <Image src={c.image} alt={c.title} fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover transition duration-[1.2s] group-hover:scale-110" />
              <div className={`absolute inset-0 bg-gradient-to-t ${c.tone} via-transparent to-transparent`} />
              <div className="absolute inset-x-0 bottom-0 p-8 text-ivory" style={{ transform: "translateZ(40px)" }}>
                <p className="text-xs uppercase tracking-[0.3em] text-gold-100">{c.count} products</p>
                <h3 className="mt-2 text-3xl text-ivory md:text-4xl">{c.title}</h3>
                <p className="mt-2 max-w-sm text-sm text-ivory/80">{c.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-ivory/15 px-5 py-2.5 text-sm backdrop-blur transition group-hover:bg-gold group-hover:text-brown-900">
                  Explore <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          </Tilt>
        </Reveal>
      ))}
    </div>
  );
}

export function Offers({
  banners,
  coupons,
}: {
  banners: { id: string; title: string; subtitle: string | null; image: string | null; ctaLabel: string | null; ctaHref: string | null }[];
  coupons: { code: string; description: string | null }[];
}) {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        {banners.map((b, i) => (
          <Reveal key={b.id} delay={i * 0.12}>
            <div className="group relative flex min-h-[260px] overflow-hidden rounded-[2rem] bg-brown text-ivory shadow-luxe">
              <div className="relative z-10 flex flex-1 flex-col justify-center p-8">
                <p className="eyebrow text-gold-100">Special offer</p>
                <h3 className="mt-2 text-3xl text-ivory">{b.title}</h3>
                {b.subtitle && <p className="mt-2 max-w-xs text-sm text-ivory/80">{b.subtitle}</p>}
                {b.ctaHref && (
                  <Link href={b.ctaHref} className="btn-gold mt-6 w-fit">
                    {b.ctaLabel ?? "Shop now"} <ArrowRight size={16} />
                  </Link>
                )}
              </div>
              {b.image && (
                <div className="relative hidden w-1/2 sm:block">
                  <Image src={b.image} alt="" fill sizes="25vw" className="object-cover transition duration-1000 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-r from-brown to-transparent" />
                </div>
              )}
            </div>
          </Reveal>
        ))}
      </div>
      {coupons.length > 0 && (
        <Reveal className="flex flex-wrap justify-center gap-4">
          {coupons.map((c) => (
            <button
              key={c.code}
              onClick={() => {
                navigator.clipboard?.writeText(c.code);
                setCopied(c.code);
                setTimeout(() => setCopied(null), 1800);
              }}
              className="group flex items-center gap-4 rounded-2xl border-2 border-dashed border-gold/60 bg-gold/5 px-5 py-3 text-left transition hover:bg-gold/10"
            >
              <span className="font-display text-xl tracking-widest text-brown">{c.code}</span>
              <span className="max-w-[220px] text-xs text-charcoal-400">{c.description}</span>
              {copied === c.code ? <Check size={16} className="text-forest" /> : <Copy size={16} className="text-gold-700" />}
            </button>
          ))}
        </Reveal>
      )}
    </div>
  );
}

export function Testimonials({ items }: { items: { id: string; name: string; location: string | null; quote: string; rating: number }[] }) {
  const loop = [...items, ...items];
  return (
    <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <motion.div className="flex w-max gap-6" animate={{ x: ["0%", "-50%"] }} transition={{ duration: Math.max(30, items.length * 9), ease: "linear", repeat: Infinity }}>
        {loop.map((t, i) => (
          <figure key={`${t.id}-${i}`} className="card w-[320px] shrink-0 p-7 sm:w-[380px]">
            <Quote className="text-gold" size={28} />
            <blockquote className="mt-3 font-display text-lg italic leading-relaxed text-brown">“{t.quote}”</blockquote>
            <figcaption className="mt-5 flex items-center justify-between">
              <span>
                <span className="block text-sm font-medium">{t.name}</span>
                {t.location && <span className="text-xs text-charcoal-400">{t.location}</span>}
              </span>
              <Stars value={t.rating} />
            </figcaption>
          </figure>
        ))}
      </motion.div>
    </div>
  );
}

export function InstagramGrid({ posts, profile, handle }: { posts: { id: string; image: string; link: string; caption: string }[]; profile: string; handle: string }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {posts.slice(0, 8).map((p, i) => (
          <Reveal key={p.id} delay={(i % 4) * 0.08}>
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="group relative block aspect-square overflow-hidden rounded-2xl bg-cream">
              <Image src={p.image} alt={p.caption || "Instagram post"} fill sizes="25vw" className="object-cover transition duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 grid place-items-center bg-brown/0 text-ivory opacity-0 transition group-hover:bg-brown/50 group-hover:opacity-100">
                <Instagram size={28} />
              </div>
            </a>
          </Reveal>
        ))}
      </div>
      <div className="mt-8 text-center">
        <a href={profile} target="_blank" rel="noopener noreferrer" className="btn-outline">
          <Instagram size={16} /> Follow {handle}
        </a>
      </div>
    </div>
  );
}
