import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import { Reveal } from "@/components/motion";

/** Henna designs rendered from the same 3D hand and pattern engine as the homepage film. */
const DESIGNS = [
  { src: "g-bridal", title: "Bridal hands", note: "Full mandala palms", w: 1200, h: 1500, span: "md:row-span-2" },
  { src: "g-arabic", title: "Arabic mehendi", note: "Bold flowing trails", w: 1000, h: 1250, span: "" },
  { src: "g-mandala", title: "Mandala designs", note: "A single centrepiece", w: 1200, h: 1200, span: "" },
  { src: "g-full", title: "Full-hand bridal", note: "Fingertip to wrist", w: 1000, h: 1500, span: "md:row-span-2" },
  { src: "g-floral", title: "Floral patterns", note: "Light, everyday blooms", w: 1000, h: 1000, span: "" },
  { src: "g-feet", title: "Feet mehendi", note: "Anklet-style borders", w: 1500, h: 1100, span: "" },
];

export function HennaDesigns() {
  return (
    <section className="relative overflow-hidden bg-wine py-20 text-ivory">
      <div className="pointer-events-none absolute inset-0 bg-mehndi opacity-[0.07]" />
      <div className="pointer-events-none absolute -right-40 top-10 h-[30rem] w-[30rem] rounded-full bg-rose/20 blur-3xl" />
      <div className="container-lux relative">
        <div className="mb-10 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-3 text-rose-300">Made with our cones</p>
            <h2 className="text-3xl leading-tight text-ivory sm:text-4xl md:text-5xl">
              Designs that <span className="italic text-rose-300">bloom</span>
            </h2>
            <p className="mt-3 max-w-xl text-ivory/70">From a single mandala to full bridal hands, every pattern starts with fresh, organic paste and a steady cone.</p>
          </div>
          <Link href="/collections/henna" className="btn-ghost shrink-0 border-ivory/30 text-ivory hover:border-rose-300 hover:bg-ivory/10">
            Shop henna cones <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid auto-rows-[220px] grid-cols-2 gap-3 sm:auto-rows-[260px] md:grid-cols-4 md:gap-4">
          {DESIGNS.map((d, i) => (
            <Reveal key={d.src} delay={i * 0.06} className={clsx("group relative overflow-hidden rounded-3xl bg-wine-700", d.span)}>
              <Link href="/collections/henna" className="absolute inset-0" aria-label={`${d.title}, shop henna cones`}>
                <Image
                  src={`/film/stills/${d.src}.webp`}
                  alt={`${d.title} henna design`}
                  fill
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.06]"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-wine/85 via-wine/10 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-4 md:p-5">
                  <span className="block font-display text-lg text-ivory md:text-xl">{d.title}</span>
                  <span className="block translate-y-1 text-xs text-ivory/70 opacity-80 transition group-hover:translate-y-0 group-hover:opacity-100">{d.note}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
