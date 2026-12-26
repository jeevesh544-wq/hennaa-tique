import type { NailCustomization } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "./db";
import { HttpError } from "./http";
import { nailImageUrl, ownsNailToken } from "./nail-storage";
import type { nailCustomizationSchema } from "./validation";

export type CustomizationView = { id: string; images: { token: string; url: string }[]; note: string | null };

export const customizationView = (row: Pick<NailCustomization, "id" | "images" | "note">): CustomizationView => ({
  id: row.id,
  images: row.images.map((token) => ({ token, url: nailImageUrl(token) })),
  note: row.note,
});

/** The product must offer customized nails and every photo must be one this shopper uploaded. */
export async function checkCustomizationInput(input: z.infer<typeof nailCustomizationSchema>, userId: string) {
  const product = await prisma.product.findUnique({ where: { id: input.productId }, select: { isActive: true, customNailsEnabled: true } });
  if (!product || !product.isActive) throw new HttpError(404, "Product not found.");
  if (!product.customNailsEnabled) throw new HttpError(400, "Customization isn't available for this product.");
  if (new Set(input.images).size !== input.images.length) throw new HttpError(400, "The same photo was added twice.");
  if (!input.images.every((t) => ownsNailToken(t, userId))) throw new HttpError(403, "One of the photos couldn't be verified. Please upload it again.");
}
