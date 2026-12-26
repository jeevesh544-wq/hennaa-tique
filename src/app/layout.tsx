import type { Metadata, Viewport } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import "./globals.css";
import { BrandProvider } from "@/components/brand/BrandProvider";
import { DEFAULT_LOGO, getSettings } from "@/lib/settings";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", weight: ["400", "500", "600", "700"], style: ["normal", "italic"] });
const poppins = Poppins({ subsets: ["latin"], variable: "--font-poppins", display: "swap", weight: ["300", "400", "500", "600"] });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hennaatique.com";

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSettings();
  // Tab icon and share image follow the logo set in Admin → Branding (original logo if it was removed).
  const icon = branding.logoUrl ?? DEFAULT_LOGO;
  return {
    metadataBase: new URL(SITE),
    title: { default: "Hennaa Tique – Organic Henna & Luxury Press-On Nails", template: "%s | Hennaa Tique" },
    description:
      "Shop organic henna cones, bridal henna collections and hand-finished luxury press-on nails from Hennaa Tique. Fresh, chemical-free and shipped worldwide.",
    keywords: ["henna cones", "organic henna", "bridal mehndi", "press-on nails", "luxury nails", "Hennaa Tique"],
    icons: { icon, apple: icon },
    openGraph: {
      type: "website",
      siteName: "Hennaa Tique",
      url: SITE,
      images: [{ url: icon, width: 500, height: 500, alt: "Hennaa Tique" }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#7A1452", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { store, branding } = await getSettings();
  return (
    <html lang="en" className={`${playfair.variable} ${poppins.variable}`}>
      <body>
        <BrandProvider brand={{ name: store.name, logoUrl: branding.logoUrl }}>{children}</BrandProvider>
      </body>
    </html>
  );
}
