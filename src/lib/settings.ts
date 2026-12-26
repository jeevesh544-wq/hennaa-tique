import { cache } from "react";
import { prisma } from "./db";

export type StoreSettings = {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  instagram: string;
  facebook: string;
  pinterest: string;
};
export type CheckoutSettings = {
  codEnabled: boolean;
  codFee: number;
  codMaxOrder: number;
  domesticShippingFee: number;
  freeShippingThreshold: number;
  internationalShippingFee: number;
  reviewsAutoApprove: boolean;
};
export type HomepageSettings = {
  heroHeadline: string;
  heroSubheadline: string;
  introTitle: string;
  introText: string;
  announcement: string;
};

export type BrandingSettings = {
  /** Company logo shown across the site; null when the admin has removed it (the store name is shown instead). */
  logoUrl: string | null;
};

/** One picture in the homepage "Designs that bloom" gallery. */
export type DesignTile = {
  id: string;
  image: string;
  title: string;
  note: string;
  link: string;
  tall: boolean; // spans two rows on desktop
  visible: boolean;
};
export type DesignGallerySettings = {
  eyebrow: string;
  title: string;
  intro: string;
  buttonLabel: string;
  buttonLink: string;
  tiles: DesignTile[];
};
export const DESIGN_TILE_LIMIT = 12;
const tile = (id: string, title: string, note: string, tall = false): DesignTile => ({ id, image: `/film/stills/${id}.webp`, title, note, link: "/collections/henna", tall, visible: true });
export const DEFAULT_DESIGN_GALLERY: DesignGallerySettings = {
  eyebrow: "Made with our cones",
  title: "Designs that bloom",
  intro: "From a single mandala to full bridal hands, every pattern starts with fresh, organic paste and a steady cone.",
  buttonLabel: "Shop henna cones",
  buttonLink: "/collections/henna",
  tiles: [
    tile("g-bridal", "Bridal hands", "Full mandala palms", true),
    tile("g-arabic", "Arabic mehendi", "Bold flowing trails"),
    tile("g-mandala", "Mandala designs", "A single centrepiece"),
    tile("g-full", "Full-hand bridal", "Fingertip to wrist", true),
    tile("g-floral", "Floral patterns", "Light, everyday blooms"),
    tile("g-feet", "Feet mehendi", "Anklet-style borders"),
  ],
};

/** The original logo shipped with the site. */
export const DEFAULT_LOGO = "/brand/logo.png";

export const DEFAULT_SETTINGS = {
  store: {
    name: "Hennaa Tique",
    email: "hello@hennaatique.com",
    phone: "+91 90000 00000",
    whatsapp: "+91 90000 00000",
    address: "India",
    instagram: "https://instagram.com/hennaa_tique",
    facebook: "https://facebook.com/hennaatique",
    pinterest: "https://pinterest.com/hennaatique",
  } as StoreSettings,
  checkout: {
    codEnabled: true,
    codFee: 4900,
    codMaxOrder: 500000,
    domesticShippingFee: 7900,
    freeShippingThreshold: 99900,
    internationalShippingFee: 149900,
    reviewsAutoApprove: true,
  } as CheckoutSettings,
  homepage: {
    heroHeadline: "Beauty in Every Detail – Crafted by Hennaa Tique.",
    heroSubheadline:
      "Organic henna cones and hand-finished press-on nails, made in small batches for modern brides, artists and everyday elegance.",
    introTitle: "Rooted in tradition, finished like couture",
    introText:
      "Hennaa Tique crafts organic henna and salon-quality press-on nails for customers around the world — every piece made fresh, packed with care and designed to make you feel celebrated.",
    announcement: "Free shipping across India on orders above ₹999 · Worldwide delivery available",
  } as HomepageSettings,
  branding: { logoUrl: DEFAULT_LOGO } as BrandingSettings,
  designs: DEFAULT_DESIGN_GALLERY,
};

export type SettingKey = keyof typeof DEFAULT_SETTINGS;

export const getSettings = cache(async () => {
  let rows: { key: string; value: unknown }[] = [];
  try {
    rows = await prisma.setting.findMany();
  } catch (e) {
    console.error("[settings] falling back to defaults:", (e as Error).message);
  }
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    store: { ...DEFAULT_SETTINGS.store, ...(map.store as object) } as StoreSettings,
    checkout: { ...DEFAULT_SETTINGS.checkout, ...(map.checkout as object) } as CheckoutSettings,
    homepage: { ...DEFAULT_SETTINGS.homepage, ...(map.homepage as object) } as HomepageSettings,
    branding: { ...DEFAULT_SETTINGS.branding, ...(map.branding as object) } as BrandingSettings,
    designs: { ...DEFAULT_SETTINGS.designs, ...(map.designs as object) } as DesignGallerySettings,
  };
});

/** Turns a stored logo path into a full URL (for emails, payment window, structured data). */
export function absoluteUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  return `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://hennaatique.com"}${path}`;
}
