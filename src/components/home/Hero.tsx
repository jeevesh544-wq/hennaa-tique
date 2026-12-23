"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), {
  ssr: false,
  loading: () => <HeroFallback />,
});

function HeroFallback() {
  return (
    <div className="relative h-full w-full">
      <Image src="/products/gilded-rose-almond-set-1.svg" alt="" fill className="object-contain opacity-80" priority />
    </div>
  );
}

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

export function Hero({ headline, subheadline }: { headline: string; subheadline: string }) {
  const [gl, setGl] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, 120]);
  const opacity = useTransform(scrollY, [0, 500], [1, 0.2]);

  useEffect(() => {
    setGl(webglAvailable());
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const [first, ...rest] = headline.split("–");

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-cream via-ivory to-cream-200">
      <div className="pointer-events-none absolute inset-0 bg-mehndi opacity-60" />
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-gold/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-[28rem] w-[28rem] rounded-full bg-forest/10 blur-3xl" />

      <div className="container-lux relative grid min-h-[calc(100svh-7rem)] items-center gap-8 py-12 lg:grid-cols-2">
        <motion.div style={{ y, opacity }} className="relative z-10 order-2 text-center lg:order-1 lg:text-left">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="eyebrow mb-5 inline-flex items-center gap-2">
            <Sparkles size={14} /> Organic Henna · Luxury Press-On Nails
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl leading-[1.08] sm:text-5xl md:text-6xl xl:text-7xl"
          >
            {first.trim()}
            {rest.length > 0 && (
              <>
                <span className="text-gold"> –</span>
                <br />
                <span className="gold-text italic">{rest.join("–").trim()}</span>
              </>
            )}
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.8 }} className="mx-auto mt-6 max-w-xl text-base text-charcoal-400 md:text-lg lg:mx-0">
            {subheadline}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="mt-9 flex flex-wrap justify-center gap-4 lg:justify-start">
            <Link href="/shop" className="btn-primary px-8 py-4">
              Shop Now <ArrowRight size={16} />
            </Link>
            <Link href="#collections" className="btn-outline px-8 py-4">
              Explore Collection
            </Link>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-10 flex flex-wrap justify-center gap-8 text-left lg:justify-start">
            {[
              ["100%", "Organic henna"],
              ["4.8★", "Average rating"],
              ["30+", "Countries shipped"],
            ].map(([n, l]) => (
              <div key={l}>
                <p className="font-display text-2xl text-brown">{n}</p>
                <p className="text-xs uppercase tracking-widest text-charcoal-400">{l}</p>
              </div>
            ))}
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative order-1 h-[360px] sm:h-[460px] lg:order-2 lg:h-[640px]"
          aria-hidden
        >
          <div className="absolute inset-[12%] rounded-full border border-gold/30" />
          <div className="absolute inset-[22%] rounded-full border border-dashed border-gold/25" />
          {gl === null ? <HeroFallback /> : gl ? <HeroScene reduced={reduced} /> : <HeroFallback />}
        </motion.div>
      </div>
    </section>
  );
}
