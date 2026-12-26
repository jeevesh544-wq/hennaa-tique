"use client";
import { createContext, useContext } from "react";

export type Brand = { name: string; logoUrl: string | null };

const BrandContext = createContext<Brand>({ name: "Hennaa Tique", logoUrl: "/brand/logo.png" });

/** Makes the company name and current logo (managed in Admin → Branding) available to every component. */
export function BrandProvider({ brand, children }: { brand: Brand; children: React.ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export const useBrand = () => useContext(BrandContext);
