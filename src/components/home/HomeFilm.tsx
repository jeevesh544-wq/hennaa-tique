"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { hasWebGL2, prefersReducedMotion, quality, type Quality } from "@/film/lib/device";
import { story } from "@/film/lib/story";

/**
 * The homepage opening: a short, scroll-driven 3D henna film.
 * Henna garden → the Hennaa Tique cone being filled → henna drawn live on a palm → bridal reveal.
 * Scroll position is the film's only clock. Phones get a lighter 3D tier; reduced-motion and
 * no-WebGL visitors get a still frame with the same copy and buttons.
 */

const World = dynamic(() => import("@/film/three/World"), { ssr: false });

/** If the 3D world throws (driver, memory, lost context) the visitor keeps the still frame. */
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() {
    return { bad: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.bad ? null : this.props.children;
  }
}

// Scroll progress (0..1) → film time (0..6). Three shots, with one cut hidden behind a plum veil.
const SHOTS: [number, number, number, number][] = [
  [0, 0.24, 0, 0.9], // garden: the henna shrub
  [0.24, 0.42, 3.12, 3.96], // workshop: paste flows into the printed cone
  [0.42, 1, 3.96, 5.8], // palm: the design is drawn, dries, bangles and petals
];
export function filmTime(p: number) {
  for (const [a, b, t0, t1] of SHOTS) if (p <= b) return t0 + ((Math.max(p, a) - a) / (b - a)) * (t1 - t0);
  return SHOTS[SHOTS.length - 1][3];
}

/** Each caption fades in and out over its own stretch of scroll. */
function useCaption(p: MotionValue<number>, from: number, to: number, first = false, last = false) {
  const opacity = useTransform(p, first ? [0, to, to + 0.04] : last ? [from - 0.05, from, 1] : [from - 0.05, from, to, to + 0.05], first ? [1, 1, 0] : last ? [0, 1, 1] : [0, 1, 1, 0]);
  const y = useTransform(p, first ? [0, to, to + 0.04] : last ? [from - 0.05, from, 1] : [from - 0.05, from, to, to + 0.05], first ? [0, 0, -40] : last ? [40, 0, 0] : [40, 0, 0, -40]);
  const pointerEvents = useTransform(opacity, (o) => (o > 0.5 ? "auto" : "none"));
  return { opacity, y, pointerEvents };
}

// a henna trail that draws itself as the film plays
const VINE = "M20 4 C34 26 34 44 22 56 C10 66 10 50 20 52 C36 58 6 92 10 122 C13 152 34 146 28 156 C22 164 16 152 24 148 C38 146 34 200 14 226 C2 244 14 262 20 256 C26 248 12 244 12 252 C14 282 36 296 32 328 C30 356 10 352 14 362 C20 370 26 358 18 354 C4 352 6 408 26 430 C38 446 26 464 20 458 C14 450 28 446 28 456 C26 482 16 492 20 516";

function Buttons({ light }: { light?: boolean }) {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link href="/shop" className="btn-primary bg-rose px-7 py-3.5 text-ivory hover:bg-rose-600">
        Shop Now <ArrowRight size={16} />
      </Link>
      <Link href="#collections" className={light ? "btn-ghost border-ivory/40 px-7 py-3.5 text-ivory hover:border-ivory hover:bg-ivory/10" : "btn-outline px-7 py-3.5"}>
        Explore Collection
      </Link>
    </div>
  );
}

export function HomeFilm({ headline, subheadline }: { headline: string; subheadline: string }) {
  const section = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<"probe" | "film" | "still">("probe");
  const [q, setQ] = useState<Quality | null>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setMode("still"), []);

  useEffect(() => {
    const film = hasWebGL2() && !prefersReducedMotion();
    setQ(film ? quality() : null);
    setMode(film ? "film" : "still");
  }, []);

  const { scrollYProgress: p } = useScroll({ target: section, offset: ["start start", "end end"] });
  useMotionValueEvent(p, "change", (v) => {
    story.target = filmTime(v);
  });

  // Render only while the film is on screen; pointer gently steers the camera.
  useEffect(() => {
    if (mode !== "film" || !section.current) return;
    story.target = filmTime(p.get());
    story.t = story.target;
    const io = new IntersectionObserver(([e]) => {
      story.inStory = e.isIntersecting;
      setActive(e.isIntersecting && !document.hidden);
    });
    io.observe(section.current);
    const vis = () => setActive(story.inStory && !document.hidden);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      story.pointer.x = (e.clientX / innerWidth) * 2 - 1;
      story.pointer.y = 1 - (e.clientY / innerHeight) * 2;
    };
    document.addEventListener("visibilitychange", vis);
    addEventListener("pointermove", move, { passive: true });
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      removeEventListener("pointermove", move);
    };
  }, [mode, p]);

  const veil = useTransform(p, [0.19, 0.235, 0.25, 0.3], [0, 1, 1, 0]);
  const vine = useTransform(p, [0, 1], [0, 1]);
  const cue = useTransform(p, [0, 0.06], [1, 0]);
  const c1 = useCaption(p, 0, 0.16, true);
  const c2 = useCaption(p, 0.29, 0.39);
  const c3 = useCaption(p, 0.47, 0.64);
  const c4 = useCaption(p, 0.8, 1, false, true);
  const [first, ...rest] = useMemo(() => headline.split("–"), [headline]);

  // ── Still version: one full frame, same words and buttons ──
  if (mode === "still") {
    return (
      <section className="relative isolate flex min-h-[calc(100svh-7rem)] items-end overflow-hidden bg-wine text-ivory md:items-center">
        <Image src="/film/stills/story-5.webp" alt="A bridal hand finished in henna, with bangles and rose petals" fill priority sizes="100vw" className="-z-10 object-cover object-[70%_center]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-wine via-wine/50 to-transparent md:bg-gradient-to-r md:from-wine/90 md:via-wine/40" />
        <div className="container-lux py-16">
          <div className="max-w-xl">
            <p className="eyebrow mb-4 inline-flex items-center gap-2 text-rose-300"><Sparkles size={14} /> Organic Henna · Luxury Press-On Nails</p>
            <h1 className="text-4xl leading-[1.05] text-ivory sm:text-6xl">From nature <br /><span className="italic text-rose-300">to beauty</span></h1>
            <p className="mt-5 text-base text-ivory/80 md:text-lg">{subheadline}</p>
            <Buttons light />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={section} aria-label="From henna leaf to bridal design" className="relative bg-wine text-ivory" style={{ height: "480vh" }}>
      <div className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden md:top-20 md:h-[calc(100svh-5rem)]">
        {/* poster until the first 3D frame is on screen */}
        <Image
          src="/film/stills/story-0.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className={`object-cover transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-100"}`}
        />
        {mode === "film" && q && (
          <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden>
            <Guard onFail={onFail}>
              <World q={q} active={active} onReady={onReady} />
            </Guard>
          </div>
        )}

        {/* legibility: a soft plum fall-off behind the words */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-wine/90 via-wine/25 to-transparent md:bg-gradient-to-r md:from-wine/70 md:via-wine/15 md:to-transparent" />
        <motion.div className="pointer-events-none absolute inset-0 bg-wine" style={{ opacity: veil }} />

        <div className="container-lux relative h-full">
          <div className="relative h-full w-full max-w-xl">
            <motion.div style={c1} className="absolute inset-x-0 bottom-14 md:inset-y-0 md:bottom-0 md:flex md:flex-col md:justify-center">
              <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }} className="eyebrow mb-4 inline-flex items-center gap-2 text-rose-300">
                <Sparkles size={14} /> Organic Henna · Luxury Press-On Nails
              </motion.p>
              <h1 aria-label="From nature to beauty" className="text-[2.6rem] leading-[1.02] text-ivory sm:text-6xl xl:text-7xl">
                {["From nature ", "to beauty"].map((l, i) => (
                  <span key={l} className="block overflow-hidden pb-1">
                    <motion.span className="block" initial={{ y: "110%", rotate: 4 }} animate={{ y: 0, rotate: 0 }} transition={{ delay: 0.25 + i * 0.14, duration: 1.3, ease: [0.16, 1, 0.3, 1] }}>
                      {i === 1 ? <span className="italic text-rose-300">{l}</span> : l}
                    </motion.span>
                  </span>
                ))}
              </h1>
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.9 }}>
                <p className="mt-5 max-w-md text-base text-ivory/80 md:text-lg">{subheadline}</p>
                <Buttons light />
              </motion.div>
            </motion.div>

            <motion.div style={c2} className="absolute inset-x-0 bottom-14 md:inset-y-0 md:bottom-0 md:flex md:flex-col md:justify-center">
              <p className="eyebrow mb-4 text-rose-300">Hand-rolled, freshly filled</p>
              <h2 className="text-4xl leading-[1.05] text-ivory sm:text-6xl">Where art <span className="italic text-rose-300">begins</span></h2>
              <p className="mt-5 max-w-md text-ivory/80 md:text-lg">Pure leaf, ground and sifted, then piped into every Hennaa Tique cone. Every detail matters; every line has a purpose.</p>
            </motion.div>

            <motion.div style={c3} className="absolute inset-x-0 bottom-14 md:inset-y-0 md:bottom-0 md:flex md:flex-col md:justify-center">
              <p className="eyebrow mb-4 text-rose-300">Rich, natural stain</p>
              <h2 className="text-4xl leading-[1.05] text-ivory sm:text-6xl">An art that lives <span className="italic text-rose-300">on your skin</span></h2>
              <p className="mt-5 max-w-md text-ivory/80 md:text-lg">From delicate florals to intricate bridal designs, every stroke tells your story.</p>
            </motion.div>

            <motion.div style={c4} className="absolute inset-x-0 bottom-14 md:inset-y-0 md:bottom-0 md:flex md:flex-col md:justify-center">
              <p className="eyebrow mb-4 text-rose-300">Hennaa Tique</p>
              <h2 className="text-[2.1rem] leading-[1.08] text-ivory sm:text-5xl">
                {first.trim()}
                {rest.length > 0 && <span className="mt-1 block italic text-rose-300"> {rest.join("–").trim()}</span>}
              </h2>
              <p className="mt-5 max-w-md text-ivory/80 md:text-lg">Organic henna cones and hand-finished press-on nails, made in small batches.</p>
              <Buttons light />
            </motion.div>
          </div>
        </div>

        {/* henna-trail progress, desktop */}
        <svg viewBox="0 0 40 520" className="pointer-events-none absolute right-6 top-1/2 hidden h-[52vh] -translate-y-1/2 lg:block" aria-hidden>
          <path d={VINE} fill="none" stroke="rgba(255,252,253,.18)" strokeWidth="1.2" />
          <motion.path d={VINE} fill="none" stroke="#EE9DBE" strokeWidth="1.6" strokeLinecap="round" style={{ pathLength: vine }} />
        </svg>

        <motion.a href="#collections" style={{ opacity: cue }} className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-ivory/70 md:flex">
          Scroll <ArrowDown size={14} className="animate-bounce" />
        </motion.a>
      </div>
    </section>
  );
}
