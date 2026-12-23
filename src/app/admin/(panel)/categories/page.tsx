import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { AdminTitle, Panel } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { deleteCategory, saveCategory } from "../../actions";
import { Badge } from "@/components/ui";

export const metadata = { title: "Categories" };

type Cat = { id: string; name: string; slug: string; description: string | null; image: string | null; parentId: string | null; sortOrder: number; isActive: boolean };

function CategoryFields({ c, parents }: { c?: Cat; parents: { id: string; name: string }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-6">
      {c && <input type="hidden" name="id" value={c.id} />}
      <input name="name" defaultValue={c?.name} placeholder="Name" className="input py-2 sm:col-span-2" required />
      <input name="slug" defaultValue={c?.slug} placeholder="slug (auto)" className="input py-2 sm:col-span-1" />
      <select name="parentId" defaultValue={c?.parentId ?? ""} className="input py-2 sm:col-span-2">
        <option value="">Top-level category</option>
        {parents.filter((p) => p.id !== c?.id).map((p) => (
          <option key={p.id} value={p.id}>Inside: {p.name}</option>
        ))}
      </select>
      <input name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} className="input py-2 sm:col-span-1" aria-label="Sort order" />
      <input name="description" defaultValue={c?.description ?? ""} placeholder="Description (shown on collection page)" className="input py-2 sm:col-span-3" />
      <input name="image" defaultValue={c?.image ?? ""} placeholder="Image URL (optional)" className="input py-2 sm:col-span-2" />
      <label className="flex items-center gap-2 text-sm sm:col-span-1"><input type="checkbox" name="isActive" defaultChecked={c?.isActive ?? true} className="accent-brown" /> Active</label>
    </div>
  );
}

export default async function CategoriesPage() {
  await requireAdminPage("MANAGER");
  const cats = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
  const roots = cats.filter((c) => !c.parentId);
  const parents = roots.map((r) => ({ id: r.id, name: r.name }));

  return (
    <div className="space-y-6">
      <AdminTitle title="Categories" subtitle="Top-level categories appear in the menu; sub-categories group products inside them." />
      <Panel title="Add a category">
        <ActionForm action={saveCategory} resetOnSuccess className="space-y-3">
          <CategoryFields parents={parents} />
          <Submit>Add category</Submit>
        </ActionForm>
      </Panel>
      {roots.map((r) => (
        <Panel key={r.id} title={r.name} action={<Badge tone={r.isActive ? "green" : "grey"}>{r.isActive ? "Active" : "Hidden"}</Badge>}>
          <div className="space-y-4">
            <ActionForm action={saveCategory} className="space-y-2 rounded-xl bg-cream/40 p-3">
              <CategoryFields c={r} parents={parents} />
              <Submit variant="outline">Save</Submit>
            </ActionForm>
            {cats.filter((c) => c.parentId === r.id).map((c) => (
              <div key={c.id} className="rounded-xl border border-brown/10 p-3">
                <p className="mb-2 text-xs text-charcoal-400">{c._count.products} products</p>
                <ActionForm action={saveCategory} className="space-y-2">
                  <CategoryFields c={c} parents={parents} />
                  <Submit variant="outline">Save</Submit>
                </ActionForm>
                <ActionForm action={deleteCategory} confirm={`Delete "${c.name}"?`} className="mt-2">
                  <input type="hidden" name="id" value={c.id} />
                  <Submit variant="ghost" className="text-xs text-red-600">Delete</Submit>
                </ActionForm>
              </div>
            ))}
          </div>
        </Panel>
      ))}
    </div>
  );
}
