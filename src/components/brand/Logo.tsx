"use client";
import Image from "next/image";
import clsx from "clsx";
import { useBrand } from "./BrandProvider";

/**
 * The company logo from Admin → Branding. When the logo has been removed, the store name is shown instead.
 * `size` renders a fixed square; `fill` fills the parent (which must be positioned).
 */
export function Logo({ size = 64, fill, sizes, className, priority = true }: { size?: number; fill?: boolean; sizes?: string; className?: string; priority?: boolean }) {
  const { name, logoUrl } = useBrand();
  if (!logoUrl) {
    // Large spots show the full name; small spots (header, menus) show a monogram next to the name text.
    if (fill) {
      return (
        <span className={clsx("absolute inset-0 flex items-center justify-center text-center font-display text-4xl leading-tight text-plum", className)} aria-label={name}>
          {name}
        </span>
      );
    }
    return <Monogram name={name} size={size} className={className} />;
  }
  // The original logo has a white background; multiply blends it naturally into blush/ivory surfaces.
  return fill ? (
    <Image src={logoUrl} alt={`${name} logo`} fill sizes={sizes ?? "400px"} priority={priority} className={clsx("object-contain mix-blend-multiply", className)} />
  ) : (
    <Image src={logoUrl} alt={`${name} logo`} width={size} height={size} priority={priority} className={clsx("object-contain mix-blend-multiply", className)} style={{ width: size, height: size }} />
  );
}

export function monogram(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
}

export function Monogram({ name, size, className }: { name: string; size: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={name}
      className={clsx("inline-grid shrink-0 place-items-center rounded-full border-2 border-plum/70 bg-ivory font-display text-plum", className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {monogram(name)}
    </span>
  );
}
