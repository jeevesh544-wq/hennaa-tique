"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Sparkles, Trash2, Upload } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api-client";
import { formatQuantity, slugify, VARIANT_UNITS, VARIANT_UNIT_LABEL, type VariantUnit } from "@/lib/format";

type Variant = { id?: string; name: string; size: string; quantity: string; unit: VariantUnit | ""; color: string; colorHex: string; sku: string; price: string; salePrice: string; stock: string; isActive: boolean };
export type ProductFormValue = {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: string;
  salePrice: string;
  stock: string;
  categoryId: string;
  tags: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  weightGrams: string;
  customNailsEnabled: boolean;
  customNailsInstructions: string;
  images: { url: string; alt: string }[];
  variants: Variant[];
};

const rupeesToPaise = (s: string) => (s.trim() === "" ? null : Math.round(Number(s) * 100));

export function ProductForm({ initial, categories }: { initial: ProductFormValue; categories: { id: string; label: string }[] }) {
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((p) => ({ ...p, [k]: val }));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setMsg(null);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("files", f));
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      set("images", [...v.images, ...(data.urls as string[]).map((url) => ({ url, alt: v.name }))]);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message || "Upload failed" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const moveImage = (i: number, d: -1 | 1) => {
    const imgs = [...v.images];
    const j = i + d;
    if (j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    set("images", imgs);
  };

  const setVariant = (i: number, patch: Partial<Variant>) => set("variants", v.variants.map((x, j) => (i === j ? { ...x, ...patch } : x)));
  const addVariant = () => set("variants", [...v.variants, { name: "", size: "", quantity: "", unit: "", color: "", colorHex: "", sku: "", price: "", salePrice: "", stock: "0", isActive: true }]);
  const moveVariant = (i: number, d: -1 | 1) => {
    const list = [...v.variants];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    set("variants", list);
  };

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const body = {
        name: v.name,
        slug: v.slug || slugify(v.name),
        sku: v.sku || null,
        shortDescription: v.shortDescription || null,
        description: v.description,
        price: rupeesToPaise(v.price) ?? 0,
        salePrice: rupeesToPaise(v.salePrice),
        stock: Number(v.stock || 0),
        categoryId: v.categoryId,
        tags: v.tags.split(",").map((t) => t.trim()).filter(Boolean),
        isFeatured: v.isFeatured,
        isBestSeller: v.isBestSeller,
        isActive: v.isActive,
        weightGrams: v.weightGrams ? Number(v.weightGrams) : null,
        customNailsEnabled: v.customNailsEnabled,
        customNailsInstructions: v.customNailsInstructions.trim() || null,
        images: v.images.map((i) => ({ url: i.url, alt: i.alt || v.name })),
        variants: v.variants.map((x) => ({
          id: x.id,
          name: x.name || [formatQuantity(x.quantity, x.unit || null) ?? x.size, x.color].filter(Boolean).join(" · "),
          size: x.size || null,
          quantity: x.quantity ? Number(x.quantity) : null,
          unit: x.unit || null,
          color: x.color || null,
          colorHex: x.colorHex || null,
          sku: x.sku || null,
          price: rupeesToPaise(x.price),
          salePrice: rupeesToPaise(x.salePrice),
          stock: Number(x.stock || 0),
          isActive: x.isActive,
        })),
      };
      if (v.id) {
        await api(`/api/admin/products/${v.id}`, { method: "PUT", body });
        setMsg({ ok: true, text: "Saved — the store is updated." });
        router.refresh();
      } else {
        const r = await api<{ id: string }>("/api/admin/products", { body });
        router.replace(`/admin/products/${r.id}?created=1`);
      }
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!v.id || !confirm(`Delete "${v.name}" permanently? Past orders keep their details. Consider deactivating instead.`)) return;
    try {
      await api(`/api/admin/products/${v.id}`, { method: "DELETE" });
      router.replace("/admin/products");
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  const L = ({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) => (
    <label className="label" htmlFor={htmlFor}>
      {children}
    </label>
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
      <div className="space-y-6">
        <section className="rounded-2xl border border-plum/10 bg-white p-5">
          <h2 className="mb-4 font-display text-xl text-plum">Details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <L htmlFor="name">Product name</L>
              <input id="name" className="input" value={v.name} onChange={(e) => set("name", e.target.value)} onBlur={() => !v.slug && set("slug", slugify(v.name))} />
            </div>
            <div>
              <L htmlFor="slug">URL slug</L>
              <input id="slug" className="input" value={v.slug} onChange={(e) => set("slug", slugify(e.target.value))} placeholder="auto-generated" />
            </div>
            <div>
              <L htmlFor="sku">SKU</L>
              <input id="sku" className="input" value={v.sku} onChange={(e) => set("sku", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <L htmlFor="short">Short description</L>
              <input id="short" className="input" value={v.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} maxLength={300} />
            </div>
            <div className="sm:col-span-2">
              <L htmlFor="desc">Full description</L>
              <textarea id="desc" className="input min-h-48" value={v.description} onChange={(e) => set("description", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <L htmlFor="tags">Tags (comma separated)</L>
              <input id="tags" className="input" value={v.tags} onChange={(e) => set("tags", e.target.value)} placeholder="bridal, organic, gift" />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-plum/10 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl text-plum">Images</h2>
            <span className="text-xs text-charcoal-400">First image is the main photo · JPG/PNG/WebP up to 5 MB</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {v.images.map((img, i) => (
              <div key={img.url + i} className="group relative aspect-square overflow-hidden rounded-xl bg-blush">
                <Image src={img.url} alt="" fill sizes="200px" className="object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-plum px-2 py-0.5 text-[10px] text-ivory">Main</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-charcoal/70 p-2 opacity-0 transition group-hover:opacity-100">
                  <span className="flex gap-1">
                    <button type="button" onClick={() => moveImage(i, -1)} className="rounded bg-white/90 p-1" aria-label="Move left"><ArrowUp size={14} className="-rotate-90" /></button>
                    <button type="button" onClick={() => moveImage(i, 1)} className="rounded bg-white/90 p-1" aria-label="Move right"><ArrowDown size={14} className="-rotate-90" /></button>
                  </span>
                  <button type="button" onClick={() => set("images", v.images.filter((_, j) => j !== i))} className="rounded bg-white/90 p-1 text-red-600" aria-label="Remove image"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-plum/20 text-sm text-charcoal-400 transition hover:border-rose hover:text-plum">
              {uploading ? <Upload className="animate-bounce" /> : <ImagePlus />}
              {uploading ? "Uploading…" : "Upload images"}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => upload(e.target.files)} />
          </div>
          <div className="mt-3 flex gap-2">
            <input className="input py-2 text-xs" placeholder="…or paste an image URL (https:// or /products/…)" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} />
            <button
              type="button"
              className="btn-outline px-4 py-2 text-xs"
              onClick={() => {
                if (/^(https:\/\/|\/)/.test(urlInput)) {
                  set("images", [...v.images, { url: urlInput, alt: v.name }]);
                  setUrlInput("");
                }
              }}
            >
              Add
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-plum/10 bg-white p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl text-plum">Variants</h2>
              <p className="text-xs text-charcoal-400">{v.variants.length ? `${v.variants.length} option${v.variants.length > 1 ? "s" : ""} · stock is tracked per variant` : "Optional: sizes, colours or pack options"}</p>
            </div>
            <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={addVariant}>
              <Plus size={14} /> Add variant
            </button>
          </div>
          <p className="mb-4 text-xs leading-relaxed text-charcoal-400">
            For liquids and powders, enter a quantity and pick ml, L, g or kg: the size customers see (e.g. “250 ml”) is filled in for you. Leave a price empty to use the product price.
          </p>
          {v.variants.length === 0 ? (
            <button type="button" onClick={addVariant} className="flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-plum/15 px-4 py-8 text-sm text-charcoal-400 transition hover:border-rose hover:text-plum">
              <Plus size={18} /> Add the first variant
            </button>
          ) : (
            <ol className="space-y-3">
              {v.variants.map((x, i) => {
                const measured = formatQuantity(x.quantity, x.unit || null);
                const label = x.name || [measured ?? x.size, x.color].filter(Boolean).join(" · ") || `Variant ${i + 1}`;
                const vid = `v${i}`;
                return (
                  <li key={x.id ?? `n${i}`} className={clsx("rounded-xl border bg-ivory/60 p-4 transition", x.isActive ? "border-plum/10" : "border-dashed border-charcoal/20 opacity-75")}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-plum">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-plum/10 text-[11px]">{i + 1}</span>
                        <span className="truncate">{label}</span>
                      </p>
                      <div className="flex items-center gap-1">
                        <label className="flex cursor-pointer items-center gap-2 rounded-full px-2 py-1 text-xs text-charcoal-400 hover:bg-plum/5">
                          <input type="checkbox" className="accent-plum" checked={x.isActive} onChange={(e) => setVariant(i, { isActive: e.target.checked })} />
                          {x.isActive ? "Active" : "Hidden"}
                        </label>
                        <button type="button" onClick={() => moveVariant(i, -1)} disabled={i === 0} className="rounded-full p-1.5 text-charcoal-400 hover:bg-plum/5 disabled:opacity-30" aria-label="Move up"><ArrowUp size={14} /></button>
                        <button type="button" onClick={() => moveVariant(i, 1)} disabled={i === v.variants.length - 1} className="rounded-full p-1.5 text-charcoal-400 hover:bg-plum/5 disabled:opacity-30" aria-label="Move down"><ArrowDown size={14} /></button>
                        <button type="button" onClick={() => set("variants", v.variants.filter((_, j) => j !== i))} className="rounded-full p-1.5 text-red-600 hover:bg-red-50" aria-label={`Remove ${label}`}><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      <div className="col-span-2">
                        <L htmlFor={`${vid}-qty`}>Quantity &amp; unit</L>
                        <div className="flex">
                          <input id={`${vid}-qty`} type="number" step="any" min="0" inputMode="decimal" className="input min-w-0 rounded-r-none" value={x.quantity} onChange={(e) => setVariant(i, { quantity: e.target.value })} placeholder="e.g. 250" />
                          <select aria-label="Unit" className="input w-24 shrink-0 rounded-l-none border-l-0 bg-blush/40" value={x.unit} onChange={(e) => setVariant(i, { unit: e.target.value as VariantUnit | "" })}>
                            <option value="">No unit</option>
                            {VARIANT_UNITS.map((u) => (
                              <option key={u} value={u}>{VARIANT_UNIT_LABEL[u]}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="col-span-2 md:col-span-1">
                        <L htmlFor={`${vid}-size`}>Size label</L>
                        <input id={`${vid}-size`} className="input disabled:bg-blush/40 disabled:text-charcoal-400" value={measured ?? x.size} disabled={!!measured} title={measured ? "Set from quantity and unit" : undefined} onChange={(e) => setVariant(i, { size: e.target.value })} placeholder="S, M, Pack of 3…" />
                      </div>
                      <div className="col-span-2 md:col-span-1">
                        <L htmlFor={`${vid}-name`}>Display name</L>
                        <input id={`${vid}-name`} className="input" value={x.name} onChange={(e) => setVariant(i, { name: e.target.value })} placeholder={[measured ?? x.size, x.color].filter(Boolean).join(" · ") || "Auto"} />
                      </div>
                      <div className="col-span-2">
                        <L htmlFor={`${vid}-color`}>Colour (optional)</L>
                        <div className="flex gap-2">
                          <input type="color" aria-label="Colour swatch" className="h-[46px] w-12 shrink-0 cursor-pointer rounded-xl border border-plum/15 bg-white p-1" value={x.colorHex || "#cccccc"} onChange={(e) => setVariant(i, { colorHex: e.target.value })} />
                          <input id={`${vid}-color`} className="input min-w-0" value={x.color} onChange={(e) => setVariant(i, { color: e.target.value })} placeholder="e.g. Rose Gold" />
                        </div>
                      </div>
                      <div className="col-span-2">
                        <L htmlFor={`${vid}-sku`}>SKU</L>
                        <input id={`${vid}-sku`} className="input" value={x.sku} onChange={(e) => setVariant(i, { sku: e.target.value })} placeholder="Optional" />
                      </div>
                      <div>
                        <L htmlFor={`${vid}-price`}>Price (₹)</L>
                        <input id={`${vid}-price`} type="number" step="0.01" min="0" inputMode="decimal" className="input" value={x.price} onChange={(e) => setVariant(i, { price: e.target.value })} placeholder={v.price || "Product price"} />
                      </div>
                      <div>
                        <L htmlFor={`${vid}-sale`}>Sale (₹)</L>
                        <input id={`${vid}-sale`} type="number" step="0.01" min="0" inputMode="decimal" className="input" value={x.salePrice} onChange={(e) => setVariant(i, { salePrice: e.target.value })} placeholder="Optional" />
                      </div>
                      <div className="col-span-2 md:col-span-2">
                        <L htmlFor={`${vid}-stock`}>Stock</L>
                        <input id={`${vid}-stock`} type="number" min="0" inputMode="numeric" className="input" value={x.stock} onChange={(e) => setVariant(i, { stock: e.target.value })} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
        <section className="rounded-2xl border border-plum/10 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 font-display text-xl text-plum">
                <Sparkles size={18} className="text-rose" /> Customized Nails
              </h2>
              <p className="mt-1 text-xs text-charcoal-400">Let shoppers upload up to 5 design reference photos for this product. The photos stay with their order.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={v.customNailsEnabled}
              aria-label="Enable Customized Nails"
              onClick={() => set("customNailsEnabled", !v.customNailsEnabled)}
              className="flex shrink-0 items-center gap-3 rounded-full border border-plum/15 py-1.5 pl-4 pr-1.5 text-sm text-plum transition hover:border-rose"
            >
              <span className="font-medium">{v.customNailsEnabled ? "ON" : "OFF"}</span>
              <span className={clsx("h-7 w-12 rounded-full p-0.5 transition", v.customNailsEnabled ? "bg-plum" : "bg-charcoal/20")}>
                <span className={clsx("block h-6 w-6 rounded-full bg-white shadow transition", v.customNailsEnabled && "translate-x-5")} />
              </span>
            </button>
          </div>
          <div className={clsx("mt-4 transition", !v.customNailsEnabled && "opacity-60")}>
            <L htmlFor="cni">Customized Nail Instructions</L>
            <textarea
              id="cni"
              className="input min-h-36"
              maxLength={3000}
              value={v.customNailsInstructions}
              onChange={(e) => set("customNailsInstructions", e.target.value)}
              placeholder={"e.g.\n• Upload clear photos of the nail design you love (up to 5).\n• Include a photo of your hand next to a ruler for sizing.\n• Mention your preferred shape and length in the note."}
            />
            <p className="mt-1 flex justify-between gap-2 text-xs text-charcoal-400">
              <span>{v.customNailsEnabled ? "Shown to shoppers in the “Customize Your Nails” popup." : "Saved, but hidden from shoppers while customization is OFF."}</span>
              <span>{v.customNailsInstructions.length}/3000</span>
            </p>
          </div>
        </section>
      </div>

      <div className="space-y-6">
        <section className="space-y-4 rounded-2xl border border-plum/10 bg-white p-5 xl:sticky xl:top-24">
          <h2 className="font-display text-xl text-plum">Pricing & stock</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <L htmlFor="price">Price (₹)</L>
              <input id="price" type="number" step="0.01" min="1" className="input" value={v.price} onChange={(e) => set("price", e.target.value)} />
            </div>
            <div>
              <L htmlFor="sale">Discounted (₹)</L>
              <input id="sale" type="number" step="0.01" min="0" className="input" value={v.salePrice} onChange={(e) => set("salePrice", e.target.value)} placeholder="optional" />
            </div>
            <div>
              <L htmlFor="stock">Stock</L>
              <input id="stock" type="number" min="0" className="input" value={v.stock} onChange={(e) => set("stock", e.target.value)} disabled={v.variants.length > 0} title={v.variants.length ? "Stock is set per variant" : undefined} />
            </div>
            <div>
              <L htmlFor="w">Weight (g)</L>
              <input id="w" type="number" min="0" className="input" value={v.weightGrams} onChange={(e) => set("weightGrams", e.target.value)} />
            </div>
          </div>
          <div>
            <L htmlFor="cat">Category</L>
            <select id="cat" className="input" value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">Choose…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2 text-sm">
            {(
              [
                ["isActive", "Active (visible in store)"],
                ["isFeatured", "Featured on homepage"],
                ["isBestSeller", "Best seller"],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" className="accent-plum" checked={v[k]} onChange={(e) => set(k, e.target.checked)} /> {l}
              </label>
            ))}
          </div>
          {msg && <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-forest/10 text-forest" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
          <button className="btn-primary w-full" onClick={save} disabled={busy || uploading}>
            {busy ? "Saving…" : v.id ? "Save changes" : "Create product"}
          </button>
          {v.id && (
            <div className="flex gap-2">
              <a href={`/product/${v.slug}`} target="_blank" className="btn-outline flex-1 py-2 text-xs">View in store</a>
              <button className="btn flex-1 border border-red-200 py-2 text-xs text-red-700 hover:bg-red-50" onClick={remove}>Delete</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
