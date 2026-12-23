import type { Coupon } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { rupees } from "@/lib/admin-data";
import { AdminTitle, Panel } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { deleteCoupon, saveCoupon } from "../../actions";
import { Badge } from "@/components/ui";

export const metadata = { title: "Coupons" };
const d = (x: Date | null) => (x ? new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

function CouponFields({ c }: { c?: Coupon }) {
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div><label className="label">Code</label><input name="code" defaultValue={c?.code} className="input py-2 uppercase" required /></div>
      <div>
        <label className="label">Type</label>
        <select name="type" defaultValue={c?.type ?? "PERCENT"} className="input py-2">
          <option value="PERCENT">% off</option>
          <option value="FIXED">₹ off</option>
          <option value="FREE_SHIPPING">Free shipping</option>
        </select>
      </div>
      <div><label className="label">Value (% or ₹)</label><input name="value" type="number" step="0.01" min="0" defaultValue={c ? (c.type === "FIXED" ? c.value / 100 : c.value) : ""} className="input py-2" /></div>
      <div><label className="label">Min. order ₹</label><input name="minOrderAmount" type="number" step="0.01" min="0" defaultValue={rupees(c?.minOrderAmount ?? 0)} className="input py-2" /></div>
      <div className="sm:col-span-2"><label className="label">Description (shown to customers)</label><input name="description" defaultValue={c?.description ?? ""} className="input py-2" /></div>
      <div><label className="label">Max discount ₹ (for %)</label><input name="maxDiscount" type="number" step="0.01" min="0" defaultValue={rupees(c?.maxDiscount)} className="input py-2" /></div>
      <div><label className="label">Total uses allowed</label><input name="usageLimit" type="number" min="1" defaultValue={c?.usageLimit ?? ""} className="input py-2" placeholder="unlimited" /></div>
      <div><label className="label">Uses per customer</label><input name="perUserLimit" type="number" min="1" defaultValue={c?.perUserLimit ?? 1} className="input py-2" /></div>
      <div><label className="label">Starts</label><input name="startsAt" type="datetime-local" defaultValue={d(c?.startsAt ?? null)} className="input py-2" /></div>
      <div><label className="label">Expires</label><input name="expiresAt" type="datetime-local" defaultValue={d(c?.expiresAt ?? null)} className="input py-2" /></div>
      <div className="flex flex-col justify-end gap-1 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="isActive" defaultChecked={c?.isActive ?? true} className="accent-brown" /> Active</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="showOnHomepage" defaultChecked={c?.showOnHomepage ?? false} className="accent-brown" /> Show on homepage</label>
      </div>
    </div>
  );
}

export default async function CouponsPage() {
  await requireAdminPage("MANAGER");
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <AdminTitle title="Coupons & discounts" subtitle="Discounts are validated and calculated on the server at checkout." />
      <Panel title="Create coupon">
        <ActionForm action={saveCoupon} resetOnSuccess className="space-y-3">
          <CouponFields />
          <Submit>Create coupon</Submit>
        </ActionForm>
      </Panel>
      {coupons.map((c) => (
        <Panel
          key={c.id}
          title={c.code}
          action={
            <div className="flex items-center gap-2">
              <span className="text-xs text-charcoal-400">Used {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</span>
              <Badge tone={c.isActive && (!c.expiresAt || c.expiresAt > new Date()) ? "green" : "grey"}>{c.isActive ? (c.expiresAt && c.expiresAt < new Date() ? "Expired" : "Active") : "Off"}</Badge>
              <Badge>{c.type === "PERCENT" ? `${c.value}% off` : c.type === "FIXED" ? `${formatMoney(c.value)} off` : "Free ship"}</Badge>
            </div>
          }
        >
          <ActionForm action={saveCoupon} className="space-y-3">
            <CouponFields c={c} />
            <Submit variant="outline">Save</Submit>
          </ActionForm>
          <ActionForm action={deleteCoupon} confirm={`Delete coupon ${c.code}?`} className="mt-2">
            <input type="hidden" name="id" value={c.id} />
            <Submit variant="ghost" className="text-xs text-red-600">Delete</Submit>
          </ActionForm>
        </Panel>
      ))}
    </div>
  );
}
