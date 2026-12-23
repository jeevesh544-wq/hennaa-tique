import { prisma } from "@/lib/db";
import { json, route } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Quick suggestions for the header search box. */
export const GET = route(async (req) => {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  if (q.length < 2) return json({ results: [] });
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      OR: [{ name: { contains: q, mode: "insensitive" } }, { tags: { has: q.toLowerCase() } }, { category: { name: { contains: q, mode: "insensitive" } } }],
    },
    select: { name: true, slug: true, minPrice: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } } },
    orderBy: { salesCount: "desc" },
    take: 6,
  });
  return json({ results: rows.map((r) => ({ name: r.name, slug: r.slug, price: r.minPrice, image: r.images[0]?.url ?? null })) });
});
