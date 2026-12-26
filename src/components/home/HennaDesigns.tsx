import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import clsx from "clsx";
import { Reveal } from "@/components/motion";
import type { DesignGallerySettings } from "@/lib/settings";

/**
 * Homepage "Designs that bloom" gallery. Pictures, words and order are edited in
 * Admin → Henna Designs Gallery. `preview` renders the same layout inside the admin editor.
 */
export function HennaDesigns({ gallery, preview = false }: { gallery: DesignGallerySettings; preview?: boolean }) {
  const tiles = gallery.tiles.filter((t) => t.visible && t.image);
  if (!tiles.length) return null;
  const Tile = preview ? "div" : Reveal;
  return (
    <section className={clsx("relative overflow-hidden bg-wine text-ivory", preview ? "rounded-2xl py-8" : "py-20")}>
      <div className="pointer-events-none absolute inset-0 bg-mehndi opacity-[0.07]" />
      <div className="pointer-events-none absolute -right-40 top-10 h-[30rem] w-[30rem] rounded-full bg-rose/20 blur-3xl" />
      <div className={clsx("relative", preview ? "px-5" : "container-lux")}>
        <div className="mb-10 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {gallery.eyebrow && <p className="eyebrow mb-3 text-rose-300">{gallery.eyebrow}</p>}
            <h2 className={clsx("leading-tight text-ivory", preview ? "text-2xl md:text-3xl" : "text-3xl sm:text-4xl md:text-5xl")}>
              <DesignTitle title={gallery.title} />
            </h2>
            {gallery.intro && <p className="mt-3 max-w-xl text-ivory/70">{gallery.intro}</p>}
          </div>
          {gallery.buttonLabel && (
            <Link href={gallery.buttonLink || "/shop"} tabIndex={preview ? -1 : undefined} className="btn-ghost shrink-0 border-ivory/30 text-ivory hover:border-rose-300 hover:bg-ivory/10">
              {gallery.buttonLabel} <ArrowRight size={16} />
            </Link>
          )}
        </div>

        <div className={clsx("grid grid-flow-dense grid-cols-2 gap-3 md:grid-cols-4 md:gap-4", preview ? "auto-rows-[140px]" : "auto-rows-[220px] sm:auto-rows-[260px]")}>
          {tiles.map((d, i) => (
            <Tile key={d.id} {...(preview ? {} : { delay: i * 0.06 })} className={clsx("group relative overflow-hidden rounded-3xl bg-wine-700", d.tall && "row-span-2")}>
              <Link href={d.link || "/collections/henna"} tabIndex={preview ? -1 : undefined} className="absolute inset-0" aria-label={d.title}>
                <Image
                  src={d.image}
                  alt={`${d.title} henna design`}
                  fill
                  unoptimized={d.image.startsWith("blob:")}
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.06]"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-wine/85 via-wine/10 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-4 md:p-5">
                  <span className={clsx("block font-display text-ivory", preview ? "text-sm md:text-base" : "text-lg md:text-xl")}>{d.title}</span>
                  {d.note && <span className="block translate-y-1 text-xs text-ivory/70 opacity-80 transition group-hover:translate-y-0 group-hover:opacity-100">{d.note}</span>}
                </span>
              </Link>
            </Tile>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The last word of the title gets the italic rose accent, as in the rest of the site. */
function DesignTitle({ title }: { title: string }) {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return <>{title}</>;
  const last = words.pop();
  return (
    <>
      {words.join(" ")} <span className="italic text-rose-300">{last}</span>
    </>
  );
}
