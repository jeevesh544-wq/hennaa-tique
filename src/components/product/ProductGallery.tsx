"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { Tilt } from "@/components/motion";
import { useBrand } from "@/components/brand/BrandProvider";

export function ProductGallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const { logoUrl } = useBrand();
  const list = images.length ? images : [{ url: logoUrl ?? "/brand/logo.png", alt: name }];
  const current = list[Math.min(active, list.length - 1)];

  return (
    <div className="flex flex-col-reverse gap-4 md:flex-row">
      <div className="no-scrollbar flex gap-3 overflow-x-auto md:flex-col">
        {list.map((img, i) => (
          <button
            key={img.url + i}
            onClick={() => setActive(i)}
            className={clsx("relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-blush ring-2 transition", i === active ? "ring-rose" : "ring-transparent hover:ring-rose/40")}
            aria-label={`Show image ${i + 1}`}
          >
            <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
          </button>
        ))}
      </div>
      <Tilt className="flex-1" max={5}>
        <div
          className="relative aspect-square cursor-zoom-in overflow-hidden rounded-[2rem] bg-blush shadow-luxe"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setZoom(null)}
        >
          <AnimatePresence mode="wait">
            <motion.div key={current.url} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
              <Image
                src={current.url}
                alt={current.alt ?? name}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-200"
                style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </Tilt>
    </div>
  );
}
