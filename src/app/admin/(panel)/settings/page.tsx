import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { rupees } from "@/lib/admin-data";
import { formatDate } from "@/lib/format";
import { razorpayConfigured } from "@/lib/razorpay";
import { AdminTitle, Panel } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { recomputePrices, saveSettings } from "../../actions";
import { Badge } from "@/components/ui";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdminPage("OWNER");
  const [{ store, checkout }, admins] = await Promise.all([
    getSettings(),
    prisma.admin.findMany({ select: { id: true, name: true, email: true, username: true, role: true, isActive: true, lastLoginAt: true }, orderBy: { createdAt: "asc" } }),
  ]);
  const live = process.env.RAZORPAY_KEY_ID?.startsWith("rzp_live_");
  const integrations = [
    ["Razorpay payments", razorpayConfigured() ? (live ? "Live mode" : "Test mode") : "Not configured"],
    ["Razorpay webhook", process.env.RAZORPAY_WEBHOOK_SECRET ? "Configured" : "Not configured"],
    ["Email (SMTP)", process.env.SMTP_HOST ? "Configured" : "Not configured — emails are only logged"],
    ["SMS (Twilio)", process.env.TWILIO_ACCOUNT_SID ? "Configured" : "Not configured — SMS are only logged"],
    ["Image storage (Cloudinary)", process.env.CLOUDINARY_CLOUD_NAME ? "Configured" : "Local folder (development only)"],
    ["Instagram feed", process.env.INSTAGRAM_ACCESS_TOKEN ? "Configured" : "Showing product tiles"],
  ];

  return (
    <div className="space-y-6">
      <AdminTitle title="Website settings" subtitle="Store details, delivery charges and payment options." />
      <ActionForm action={saveSettings} className="space-y-6">
        <Panel title="Store details">
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["name", "Store name", store.name],
                ["email", "Support email", store.email],
                ["phone", "Phone", store.phone],
                ["whatsapp", "WhatsApp", store.whatsapp],
                ["address", "Address", store.address],
                ["instagram", "Instagram URL", store.instagram],
                ["facebook", "Facebook URL", store.facebook],
                ["pinterest", "Pinterest URL", store.pinterest],
              ] as const
            ).map(([k, l, v]) => (
              <div key={k}><label className="label">{l}</label><input name={k} defaultValue={v} className="input py-2" /></div>
            ))}
          </div>
        </Panel>
        <Panel title="Delivery & payment">
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label">Domestic delivery fee ₹</label><input name="domesticShippingFee" type="number" step="0.01" min="0" defaultValue={rupees(checkout.domesticShippingFee)} className="input py-2" /></div>
            <div><label className="label">Free delivery above ₹</label><input name="freeShippingThreshold" type="number" step="0.01" min="0" defaultValue={rupees(checkout.freeShippingThreshold)} className="input py-2" /></div>
            <div><label className="label">International delivery fee ₹</label><input name="internationalShippingFee" type="number" step="0.01" min="0" defaultValue={rupees(checkout.internationalShippingFee)} className="input py-2" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="codEnabled" defaultChecked={checkout.codEnabled} className="accent-brown" /> Enable Cash on Delivery (India only)</label>
            <div><label className="label">COD handling fee ₹</label><input name="codFee" type="number" step="0.01" min="0" defaultValue={rupees(checkout.codFee)} className="input py-2" /></div>
            <div><label className="label">COD max order value ₹</label><input name="codMaxOrder" type="number" step="0.01" min="0" defaultValue={rupees(checkout.codMaxOrder)} className="input py-2" /></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="reviewsAutoApprove" defaultChecked={checkout.reviewsAutoApprove} className="accent-brown" /> Publish customer reviews immediately (otherwise they wait for approval)</label>
          </div>
        </Panel>
        <Submit>Save settings</Submit>
      </ActionForm>

      <Panel title="Integrations">
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {integrations.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between rounded-lg bg-cream/50 px-3 py-2">
              <span>{k}</span>
              <Badge tone={v.startsWith("Not") || v.startsWith("Local") || v.startsWith("Showing") ? "gold" : "green"}>{v}</Badge>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-charcoal-400">API keys are set as environment variables on your server and are never shown here. See SETUP.md.</p>
      </Panel>

      <Panel title="Admin accounts">
        <ul className="divide-y divide-brown/10 text-sm">
          {admins.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{a.name} · {a.email} <span className="text-charcoal-400">(@{a.username})</span></span>
              <span className="flex items-center gap-2">
                <Badge tone="brown">{a.role}</Badge>
                {!a.isActive && <Badge tone="red">Disabled</Badge>}
                <span className="text-xs text-charcoal-400">{a.lastLoginAt ? `Last login ${formatDate(a.lastLoginAt, true)}` : "Never logged in"}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-charcoal-400">
          For security, admin accounts are created only from the server: <code className="rounded bg-cream px-1">npm run admin:create -- --email staff@hennaatique.com --role STAFF</code>
        </p>
      </Panel>

      <Panel title="Maintenance">
        <ActionForm action={recomputePrices}>
          <p className="mb-2 text-sm text-charcoal-400">If prices were edited directly in the database, recompute the values used for price filtering and sorting.</p>
          <Submit variant="outline">Recompute price index</Submit>
        </ActionForm>
      </Panel>
    </div>
  );
}
