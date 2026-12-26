import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { prisma } from "./db";
import { computeMinPrice } from "./catalog";
import { formatQuantity, slugify } from "./format";
import { HttpError } from "./http";
import type { productInputSchema } from "./validation";

export type ProductInput = z.infer<typeof productInputSchema>;

type VariantInput = ProductInput["variants"][number];

/** Measured variants (ml, L, g, kg) get their size label from quantity + unit. */
function variantMeasure(v: VariantInput) {
  const measured = formatQuantity(v.quantity, v.unit);
  return {
    size: measured ?? (v.size || null),
    quantity: measured ? v.quantity! : null,
    unit: measured ? v.unit! : null,
  };
}

async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base) || "product";
  let slug = root;
  for (let i = 2; ; i++) {
    const hit = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${root}-${i}`;
  }
}

function checkVariants(input: ProductInput) {
  for (const v of input.variants) {
    if (v.salePrice != null && v.price == null) throw new HttpError(400, `Variant "${v.name}": set a price before a discounted price.`);
    if (v.salePrice != null && v.price != null && v.salePrice >= v.price) throw new HttpError(400, `Variant "${v.name}": discounted price must be lower than its price.`);
  }
}

/** Every storefront page that shows products is refreshed after a catalogue change. */
export function refreshStorefront(slug?: string) {
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/product/${slug}`);
}

export async function createProduct(input: ProductInput, adminId: string) {
  checkVariants(input);
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) throw new HttpError(400, "Choose a valid category.");
  const slug = await uniqueSlug(input.slug || input.name);
  const product = await prisma.product.create({
    data: {
      name: input.name,
      slug,
      sku: input.sku || null,
      shortDescription: input.shortDescription || null,
      description: input.description,
      price: input.price,
      salePrice: input.salePrice || null,
      minPrice: computeMinPrice({ price: input.price, salePrice: input.salePrice || null }, input.variants),
      stock: input.stock,
      categoryId: input.categoryId,
      tags: input.tags.map((t) => t.toLowerCase()),
      isFeatured: input.isFeatured,
      isBestSeller: input.isBestSeller,
      isActive: input.isActive,
      weightGrams: input.weightGrams ?? null,
      customNailsEnabled: input.customNailsEnabled,
      customNailsInstructions: input.customNailsInstructions?.trim() || null,
      images: { create: input.images.map((img, i) => ({ url: img.url, alt: img.alt || input.name, sortOrder: i })) },
      variants: {
        create: input.variants.map((v, i) => ({
          name: v.name,
          ...variantMeasure(v),
          color: v.color || null,
          colorHex: v.colorHex || null,
          sku: v.sku || null,
          price: v.price ?? null,
          salePrice: v.salePrice ?? null,
          stock: v.stock,
          isActive: v.isActive,
          sortOrder: i,
        })),
      },
    },
  });
  await prisma.inventoryLog.create({ data: { productId: product.id, change: input.stock + input.variants.reduce((s, v) => s + v.stock, 0), reason: "restock", reference: "Product created", adminId } });
  refreshStorefront(product.slug);
  return product;
}

export async function updateProduct(id: string, input: ProductInput, adminId: string) {
  checkVariants(input);
  const existing = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
  if (!existing) throw new HttpError(404, "Product not found.");
  const slug = await uniqueSlug(input.slug || existing.slug, id);

  await prisma.$transaction(async (tx) => {
    await tx.product.update({
      where: { id },
      data: {
        name: input.name,
        slug,
        sku: input.sku || null,
        shortDescription: input.shortDescription || null,
        description: input.description,
        price: input.price,
        salePrice: input.salePrice || null,
        minPrice: computeMinPrice({ price: input.price, salePrice: input.salePrice || null }, input.variants),
        stock: input.stock,
        categoryId: input.categoryId,
        tags: input.tags.map((t) => t.toLowerCase()),
        isFeatured: input.isFeatured,
        isBestSeller: input.isBestSeller,
        isActive: input.isActive,
        weightGrams: input.weightGrams ?? null,
        customNailsEnabled: input.customNailsEnabled,
        customNailsInstructions: input.customNailsInstructions?.trim() || null,
      },
    });
    if (input.stock !== existing.stock) {
      await tx.inventoryLog.create({ data: { productId: id, change: input.stock - existing.stock, reason: "adjustment", reference: "Admin edit", adminId } });
    }

    await tx.productImage.deleteMany({ where: { productId: id } });
    if (input.images.length) {
      await tx.productImage.createMany({ data: input.images.map((img, i) => ({ productId: id, url: img.url, alt: img.alt || input.name, sortOrder: i })) });
    }

    const keepIds = input.variants.filter((v) => v.id).map((v) => v.id!);
    await tx.productVariant.deleteMany({ where: { productId: id, id: { notIn: keepIds } } });
    for (const [i, v] of input.variants.entries()) {
      const data = {
        name: v.name,
        ...variantMeasure(v),
        color: v.color || null,
        colorHex: v.colorHex || null,
        sku: v.sku || null,
        price: v.price ?? null,
        salePrice: v.salePrice ?? null,
        stock: v.stock,
        isActive: v.isActive,
        sortOrder: i,
      };
      const prev = v.id ? existing.variants.find((x) => x.id === v.id) : undefined;
      if (prev) {
        await tx.productVariant.update({ where: { id: prev.id }, data });
        if (prev.stock !== v.stock) {
          await tx.inventoryLog.create({ data: { productId: id, variantId: prev.id, change: v.stock - prev.stock, reason: "adjustment", reference: "Admin edit", adminId } });
        }
      } else {
        await tx.productVariant.create({ data: { ...data, productId: id } });
      }
    }
  });
  if (existing.slug !== slug) revalidatePath(`/product/${existing.slug}`);
  refreshStorefront(slug);
  return prisma.product.findUniqueOrThrow({ where: { id } });
}
