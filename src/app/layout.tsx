import type { Metadata, Viewport } from "next";
import { Playfair_Display, Poppins } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap", weight: ["400", "500", "600", "700"], style: ["normal", "italic"] });
const poppins = Poppins({ subsets: ["latin"], variable: "--font-poppins", display: "swap", weight: ["300", "400", "500", "600"] });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://hennaatique.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Hennaa Tique – Organic Henna & Luxury Press-On Nails", template: "%s | Hennaa Tique" },
  description:
    "Shop organic henna cones, bridal henna collections and hand-finished luxury press-on nails from Hennaa Tique. Fresh, chemical-free and shipped worldwide.",
  keywords: ["henna cones", "organic henna", "bridal mehndi", "press-on nails", "luxury nails", "Hennaa Tique"],
  icons: { icon: "/brand/logo.png", apple: "/brand/logo.png" },
  openGraph: {
    type: "website",
    siteName: "Hennaa Tique",
    url: SITE,
    images: [{ url: "/brand/logo.png", width: 500, height: 500, alt: "Hennaa Tique" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#5C3A21", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${poppins.variable}`}>
      <body>{children}</body>
    </html>
  );
}
