import { requireAdminPage } from "@/lib/auth";
import { DEFAULT_LOGO, getSettings } from "@/lib/settings";
import { AdminTitle } from "@/components/admin/ui";
import { LogoManager } from "@/components/admin/LogoManager";

export const metadata = { title: "Branding & Logo" };

export default async function BrandingAdmin() {
  await requireAdminPage("MANAGER");
  const { branding, store } = await getSettings();
  return (
    <div>
      <AdminTitle title="Branding & Logo" subtitle="Your logo appears in the header, footer, admin menu, browser tab, order emails and payment window." />
      <LogoManager current={branding.logoUrl} defaultLogo={DEFAULT_LOGO} storeName={store.name} />
    </div>
  );
}
