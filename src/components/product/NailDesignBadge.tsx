/* eslint-disable @next/next/no-img-element -- design photos are private and served with the shopper's cookie, so they skip the image optimizer */
import { Sparkles } from "lucide-react";
import clsx from "clsx";

/** "Customized nails" indicator with the shopper's reference photo thumbnails. */
export function NailDesignBadge({ images, note, size = "sm", className }: { images: string[]; note?: string | null; size?: "sm" | "md"; className?: string }) {
  const thumb = size === "md" ? "h-12 w-12" : "h-8 w-8";
  return (
    <div className={clsx("mt-1.5 space-y-1.5", className)}>
      <span className="inline-flex items-center gap-1 rounded-full bg-rose/15 px-2 py-0.5 text-[11px] font-medium text-rose-700">
        <Sparkles size={12} /> Customized nails · {images.length} photo{images.length === 1 ? "" : "s"}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {images.map((src, i) => (
          <img key={src} src={src} alt={`Design reference ${i + 1}`} loading="lazy" className={clsx(thumb, "rounded-lg border border-plum/10 bg-blush object-cover")} />
        ))}
      </div>
      {note && <p className="line-clamp-2 text-xs italic text-charcoal-400">“{note}”</p>}
    </div>
  );
}
