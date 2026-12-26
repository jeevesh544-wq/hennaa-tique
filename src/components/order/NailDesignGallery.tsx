"use client";
/* eslint-disable @next/next/no-img-element -- private, cookie-protected photos skip the image optimizer */
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";

/** Thumbnails of a customer's nail design photos; click one to see it large. */
export function NailDesignGallery({ images, label = "Design photo", size = 72, downloadable }: { images: string[]; label?: string; size?: number; downloadable?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + images.length) % images.length)), [images.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, step]);

  if (!images.length) return null;
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {images.map((src, i) => (
          <li key={src}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="block overflow-hidden rounded-xl border border-plum/10 bg-blush transition hover:ring-2 hover:ring-rose focus-visible:ring-2 focus-visible:ring-rose"
              style={{ width: size, height: size }}
              aria-label={`Enlarge ${label.toLowerCase()} ${i + 1}`}
            >
              <img src={src} alt={`${label} ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {open !== null &&
        createPortal(
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label={`${label} ${open + 1} of ${images.length}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
            <img src={images[open]} alt={`${label} ${open + 1}`} className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl" />
            <div className="absolute right-4 top-4 flex gap-2">
              {downloadable && (
                <a href={images[open]} download={`nail-design-${open + 1}`} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30" aria-label="Download photo">
                  <Download size={18} />
                </a>
              )}
              <button onClick={close} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30" aria-label="Close">
                <X size={20} />
              </button>
            </div>
            {images.length > 1 && (
              <>
                <button onClick={() => step(-1)} className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30" aria-label="Previous photo">
                  <ChevronLeft size={22} />
                </button>
                <button onClick={() => step(1)} className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/30" aria-label="Next photo">
                  <ChevronRight size={22} />
                </button>
              </>
            )}
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-xs text-white">
              {open + 1} / {images.length}
            </span>
          </div>,
          document.body,
        )}
    </>
  );
}
