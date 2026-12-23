import Image from "next/image";
import type { Banner, Testimonial } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminTitle, Panel } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { deleteBanner, deleteTestimonial, saveBanner, saveHomepage, saveTestimonial } from "../../actions";

export const metadata = { title: "Homepage & banners" };

function BannerFields({ b }: { b?: Banner }) {
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {b && <input type="hidden" name="id" value={b.id} />}
      <input name="title" defaultValue={b?.title} placeholder="Title" className="input py-2 sm:col-span-2" required />
      <input name="ctaLabel" defaultValue={b?.ctaLabel ?? ""} placeholder="Button label" className="input py-2" />
      <input name="ctaHref" defaultValue={b?.ctaHref ?? ""} placeholder="Button link e.g. /shop?filter=sale" className="input py-2" />
      <input name="subtitle" defaultValue={b?.subtitle ?? ""} placeholder="Subtitle" className="input py-2 sm:col-span-2" />
      <input name="image" defaultValue={b?.image ?? ""} placeholder="Image URL (upload via a product, or Cloudinary URL)" className="input py-2 sm:col-span-2" />
      <input name="sortOrder" type="number" defaultValue={b?.sortOrder ?? 0} className="input py-2" aria-label="Sort order" />
      <input type="hidden" name="position" value="promo" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={b?.isActive ?? true} className="accent-brown" /> Active</label>
    </div>
  );
}

function TestimonialFields({ t }: { t?: Testimonial }) {
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {t && <input type="hidden" name="id" value={t.id} />}
      <input name="name" defaultValue={t?.name} placeholder="Customer name" className="input py-2" required />
      <input name="location" defaultValue={t?.location ?? ""} placeholder="City, country" className="input py-2" />
      <input name="rating" type="number" min={1} max={5} defaultValue={t?.rating ?? 5} className="input py-2" aria-label="Rating" />
      <input name="sortOrder" type="number" defaultValue={t?.sortOrder ?? 0} className="input py-2" aria-label="Sort order" />
      <textarea name="quote" defaultValue={t?.quote} placeholder="What they said" className="input min-h-20 py-2 sm:col-span-3" required />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={t?.isActive ?? true} className="accent-brown" /> Show</label>
    </div>
  );
}

export default async function ContentPage() {
  await requireAdminPage("MANAGER");
  const [{ homepage }, banners, testimonials] = await Promise.all([
    getSettings(),
    prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <div className="space-y-6">
      <AdminTitle title="Homepage & banners" subtitle="Edit the hero text, offer banners and testimonials shown on the homepage." />
      <Panel title="Homepage text">
        <ActionForm action={saveHomepage} className="grid gap-3">
          <div><label className="label">Announcement bar</label><input name="announcement" defaultValue={homepage.announcement} className="input py-2" /></div>
          <div><label className="label">Hero headline (use “–” to split into two lines)</label><input name="heroHeadline" defaultValue={homepage.heroHeadline} className="input py-2" required /></div>
          <div><label className="label">Hero sub-headline</label><textarea name="heroSubheadline" defaultValue={homepage.heroSubheadline} className="input min-h-20 py-2" /></div>
          <div><label className="label">Brand intro title</label><input name="introTitle" defaultValue={homepage.introTitle} className="input py-2" /></div>
          <div><label className="label">Brand intro text</label><textarea name="introText" defaultValue={homepage.introText} className="input min-h-28 py-2" /></div>
          <div><Submit>Save homepage</Submit></div>
        </ActionForm>
      </Panel>

      <Panel title="Offer banners">
        <ActionForm action={saveBanner} resetOnSuccess className="mb-6 space-y-3 rounded-xl bg-cream/40 p-3">
          <p className="text-sm font-medium text-brown">New banner</p>
          <BannerFields />
          <Submit>Add banner</Submit>
        </ActionForm>
        <div className="space-y-4">
          {banners.map((b) => (
            <div key={b.id} className="flex gap-4 rounded-xl border border-brown/10 p-3">
              <span className="relative hidden h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-cream sm:block">{b.image && <Image src={b.image} alt="" fill sizes="96px" className="object-cover" />}</span>
              <div className="flex-1">
                <ActionForm action={saveBanner} className="space-y-2">
                  <BannerFields b={b} />
                  <Submit variant="outline">Save</Submit>
                </ActionForm>
                <ActionForm action={deleteBanner} confirm="Delete this banner?">
                  <input type="hidden" name="id" value={b.id} />
                  <Submit variant="ghost" className="text-xs text-red-600">Delete</Submit>
                </ActionForm>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Testimonials">
        <ActionForm action={saveTestimonial} resetOnSuccess className="mb-6 space-y-3 rounded-xl bg-cream/40 p-3">
          <p className="text-sm font-medium text-brown">New testimonial</p>
          <TestimonialFields />
          <Submit>Add testimonial</Submit>
        </ActionForm>
        <div className="space-y-4">
          {testimonials.map((t) => (
            <div key={t.id} className="rounded-xl border border-brown/10 p-3">
              <ActionForm action={saveTestimonial} className="space-y-2">
                <TestimonialFields t={t} />
                <Submit variant="outline">Save</Submit>
              </ActionForm>
              <ActionForm action={deleteTestimonial} confirm="Delete this testimonial?">
                <input type="hidden" name="id" value={t.id} />
                <Submit variant="ghost" className="text-xs text-red-600">Delete</Submit>
              </ActionForm>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
