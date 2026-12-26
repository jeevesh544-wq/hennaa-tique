import { requireAdminPage } from "@/lib/auth";
import { DEFAULT_DESIGN_GALLERY, DESIGN_TILE_LIMIT, getSettings } from "@/lib/settings";
import { AdminTitle } from "@/components/admin/ui";
import { DesignGalleryManager } from "@/components/admin/DesignGalleryManager";

export const metadata = { title: "Henna Designs Gallery" };

export default async function DesignsAdmin() {
  await requireAdminPage("MANAGER");
  const { designs } = await getSettings();
  return (
    <div>
      <AdminTitle title="Henna Designs Gallery" subtitle="The “Designs that bloom” pictures on the homepage. Change pictures and words, reorder, hide or delete, and preview before saving." />
      <DesignGalleryManager initial={designs} defaults={DEFAULT_DESIGN_GALLERY} limit={DESIGN_TILE_LIMIT} />
    </div>
  );
}
