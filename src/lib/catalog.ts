import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

export const PAGE_SIZE = 12;

export const cardInclude = {
  images: { orderBy: { sortOrder: "asc" }, take: 2 },
  variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
  category: { select: { name: true, slug: true } },
} satisfies Prisma.ProductInclude;

export type CardProduct = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

/** Lowest price a shopper can pay for this product, and the matching MRP. */
export function displayPrice(p: CardProduct) {
  if (p.variants.length === 0) return { price: p.salePrice ?? p.price, mrp: p.price };
  const options = p.variants.map((v) =>
    v.price != null ? { price: v.salePrice ?? v.price, mrp: v.price } : { price: p.salePrice ?? p.price, mrp: p.price },
  );
  return options.sort((a, b) => a.price - b.price)[0];
}

/** Same as displayPrice but from raw fields — used to keep Product.minPrice in sync on save. */
export function computeMinPrice(
  p: { price: number; salePrice: number | null },
  variants: { price?: number | null; salePrice?: number | null; isActive: boolean }[],
) {
  const active = variants.filter((v) => v.isActive);
  if (!active.length) return p.salePrice ?? p.price;
  return Math.min(...active.map((v) => (v.price != null ? v.salePrice ?? v.price : p.salePrice ?? p.price)));
}

export function totalStock(p: { stock: number; variants: { stock: number; isActive: boolean }[] }) {
  const active = p.variants.filter((v) => v.isActive);
  return active.length ? active.reduce((s, v) => s + v.stock, 0) : p.stock;
}

export type ShopQuery = {
  q?: string;
  category?: string;
  min?: string;
  max?: string;
  sort?: string;
  filter?: string;
  page?: string;
};

/** Resolves a category slug to its id plus all child ids (so "henna" includes every henna subcategory). */
async function categoryIds(slug: string) {
  const cat = await prisma.category.findUnique({ where: { slug }, include: { children: { select: { id: true } } } });
  if (!cat) return null;
  return [cat.id, ...cat.children.map((c) => c.id)];
}

export async function searchProducts(query: ShopQuery, base?: { rootCategory?: string }) {
  const page = Math.max(1, Number(query.page) || 1);
  const where: Prisma.ProductWhereInput = { isActive: true, category: { isActive: true } };
  const and: Prisma.ProductWhereInput[] = [];

  const catSlug = query.category || base?.rootCategory;
  if (catSlug) {
    const ids = await categoryIds(catSlug);
    and.push({ categoryId: { in: ids ?? ["__none__"] } });
  }
  if (query.q) {
    const q = query.q.trim().slice(0, 80);
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { shortDescription: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
        { category: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }
  // Price filter works on the effective (sale) price of the product.
  const min = query.min ? Math.round(Number(query.min) * 100) : undefined;
  const max = query.max ? Math.round(Number(query.max) * 100) : undefined;
  if (min != null && !Number.isNaN(min)) and.push({ minPrice: { gte: min } });
  if (max != null && !Number.isNaN(max)) and.push({ minPrice: { lte: max } });

  switch (query.filter) {
    case "new":
      and.push({ createdAt: { gte: new Date(Date.now() - 30 * 86400000) } });
      break;
    case "bestseller":
      and.push({ isBestSeller: true });
      break;
    case "featured":
      and.push({ isFeatured: true });
      break;
    case "sale":
      and.push({ salePrice: { not: null } });
      break;
  }
  if (and.length) where.AND = and;

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "price_asc"
      ? [{ minPrice: "asc" }]
      : query.sort === "price_desc"
        ? [{ minPrice: "desc" }]
        : query.sort === "newest"
          ? [{ createdAt: "desc" }]
          : query.sort === "rating"
            ? [{ ratingAvg: "desc" }, { ratingCount: "desc" }]
            : [{ salesCount: "desc" }, { createdAt: "desc" }]; // popularity

  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include: cardInclude, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);

  return { products: rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getCategoryTree() {
  return prisma.category.findMany({
    where: { parentId: null, isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
  });
}

export async function productsWhere(where: Prisma.ProductWhereInput, take = 8, orderBy: Prisma.ProductOrderByWithRelationInput = { salesCount: "desc" }) {
  return prisma.product.findMany({ where: { isActive: true, ...where }, include: cardInclude, orderBy, take });
}

/** Plain, serialisable shape passed to client product cards. */
export type CardData = {
  id: string;
  slug: string;
  name: string;
  category: string;
  image: string | null;
  hoverImage: string | null;
  price: number;
  mrp: number;
  rating: number;
  ratingCount: number;
  isBestSeller: boolean;
  isNew: boolean;
  stock: number;
  hasVariants: boolean;
};

export function toCard(p: CardProduct): CardData {
  const { price, mrp } = displayPrice(p);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category.name,
    image: p.images[0]?.url ?? null,
    hoverImage: p.images[1]?.url ?? null,
    price,
    mrp,
    rating: p.ratingAvg,
    ratingCount: p.ratingCount,
    isBestSeller: p.isBestSeller,
    isNew: Date.now() - new Date(p.createdAt).getTime() < 30 * 86400000,
    stock: totalStock({ stock: p.stock, variants: p.variants }),
    hasVariants: p.variants.length > 0,
  };
}
