import { prisma } from "./db";

/** Category options for select boxes, children indented under parents. */
export async function categoryOptions() {
  const cats = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const roots = cats.filter((c) => !c.parentId);
  const out: { id: string; label: string }[] = [];
  for (const r of roots) {
    out.push({ id: r.id, label: r.name });
    for (const c of cats.filter((x) => x.parentId === r.id)) out.push({ id: c.id, label: `— ${c.name}` });
  }
  return out;
}

export const rupees = (paise: number | null | undefined) => (paise == null ? "" : (paise / 100).toString());
