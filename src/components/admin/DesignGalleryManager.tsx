"use client";
/* eslint-disable @next/next/no-img-element -- card thumbnails may be local blob previews */
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, ExternalLink, ImagePlus, Loader2, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import clsx from "clsx";
import { HennaDesigns } from "@/components/home/HennaDesigns";
import type { DesignGallerySettings, DesignTile } from "@/lib/settings";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

/** A tile being edited: `file` holds a newly chosen picture that is uploaded on Save. */
type Draft = DesignTile & { file?: File; warn?: string };

const newId = () => `d-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const clean = (g: DesignGallerySettings, tiles: Draft[]): DesignGallerySettings => ({
  ...g,
  tiles: tiles.map(({ file: _f, warn: _w, ...t }) => t),
});

export function DesignGalleryManager({ initial, defaults, limit }: { initial: DesignGallerySettings; defaults: DesignGallerySettings; limit: number }) {
  const router = useRouter();
  const [head, setHead] = useState<DesignGallerySettings>(initial);
  const [tiles, setTiles] = useState<Draft[]>(initial.tiles);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState<"save" | "reset" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const target = useRef<string | null>(null); // tile id being replaced, or null for a new tile

  const current = useMemo(() => clean(head, tiles), [head, tiles]);
  const dirty = JSON.stringify(current) !== saved || tiles.some((t) => t.file);
  const visible = tiles.filter((t) => t.visible).length;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", h);
    return () => removeEventListener("beforeunload", h);
  }, [dirty]);

  const patch = (id: string, p: Partial<Draft>) => setTiles((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const move = (i: number, d: -1 | 1) =>
    setTiles((ts) => {
      const j = i + d;
      if (j < 0 || j >= ts.length) return ts;
      const next = [...ts];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const choose = (id: string | null) => {
    if (id === null && tiles.length >= limit) return setMsg({ ok: false, text: `You can show up to ${limit} designs. Delete one to add another.` });
    target.current = id;
    picker.current?.click();
  };

  const onFile = async (file: File | undefined) => {
    const id = target.current;
    target.current = null; // the next picture is a new design unless Replace is used again
    if (!file) return;
    setMsg(null);
    if (!TYPES.includes(file.type)) return setMsg({ ok: false, text: "Please choose a JPG, PNG, WebP or AVIF picture." });
    if (file.size > MAX_BYTES) return setMsg({ ok: false, text: "That picture is larger than 5 MB. Please choose a smaller one." });
    const preview = URL.createObjectURL(file);
    const size = await new Promise<{ w: number; h: number }>((ok) => {
      const img = new window.Image();
      img.onload = () => ok({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => ok({ w: 0, h: 0 });
      img.src = preview;
    });
    const warn = size.w && Math.min(size.w, size.h) < 700 ? `Low resolution (${size.w}×${size.h}). It may look blurry; 1000 px or more is best.` : undefined;
    if (id) {
      const old = tiles.find((t) => t.id === id);
      if (old?.file) URL.revokeObjectURL(old.image);
      patch(id, { image: preview, file, warn });
    } else {
      const name = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 60);
      setTiles((ts) => [...ts, { id: newId(), image: preview, file, warn, title: name ? name[0].toUpperCase() + name.slice(1) : "New design", note: "", link: "/collections/henna", tall: size.h > size.w * 1.3, visible: true }]);
    }
  };

  const remove = (t: Draft) => {
    if (!confirm(`Delete “${t.title || "this design"}” from the gallery? (It's removed when you save.)`)) return;
    if (t.file) URL.revokeObjectURL(t.image);
    setTiles((ts) => ts.filter((x) => x.id !== t.id));
  };

  const save = async () => {
    setMsg(null);
    const missing = tiles.find((t) => !t.title.trim());
    if (missing) return setMsg({ ok: false, text: "Every design needs a title." });
    setBusy("save");
    try {
      // Upload newly chosen pictures first, in one request.
      const pending = tiles.filter((t) => t.file);
      let finalTiles = tiles;
      if (pending.length) {
        const fd = new FormData();
        pending.forEach((t) => fd.append("files", t.file!));
        fd.append("kind", "designs");
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed. Please try again.");
        const urls: string[] = data.urls;
        finalTiles = tiles.map((t) => {
          const k = pending.indexOf(t);
          if (k < 0) return t;
          URL.revokeObjectURL(t.image);
          return { ...t, image: urls[k], file: undefined, warn: undefined };
        });
        setTiles(finalTiles);
      }
      const body = clean(head, finalTiles);
      const res = await fetch("/api/admin/design-gallery", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't save the gallery.");
      setSaved(JSON.stringify(body));
      setMsg({ ok: true, text: visible ? "Saved. The homepage gallery is updated." : "Saved. Every design is hidden, so the gallery is not shown on the homepage." });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const reset = async () => {
    if (!confirm("Restore the original six designs and wording? Your changes to this gallery will be replaced.")) return;
    setBusy("reset");
    setMsg(null);
    try {
      const res = await fetch("/api/admin/design-gallery", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't restore the gallery.");
      tiles.forEach((t) => t.file && URL.revokeObjectURL(t.image));
      setHead(defaults);
      setTiles(defaults.tiles);
      setSaved(JSON.stringify(defaults));
      setMsg({ ok: true, text: "Original designs restored." });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const field = (k: keyof DesignGallerySettings, label: string, max: number, ph?: string) => (
    <div>
      <label className="label" htmlFor={`g-${k}`}>{label}</label>
      <input id={`g-${k}`} className="input py-2" maxLength={max} placeholder={ph} value={head[k] as string} onChange={(e) => setHead({ ...head, [k]: e.target.value })} />
    </div>
  );

  return (
    <div className="space-y-6 pb-24">
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => (onFile(e.target.files?.[0]), (e.target.value = ""))} />

      <section className="rounded-2xl border border-plum/10 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-display text-xl text-plum">Section wording</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {field("eyebrow", "Small heading", 60, "Made with our cones")}
          {field("title", "Title (last word is shown in italic)", 80, "Designs that bloom")}
          <div className="md:col-span-2">
            <label className="label" htmlFor="g-intro">Intro text</label>
            <textarea id="g-intro" className="input min-h-20 py-2" maxLength={300} value={head.intro} onChange={(e) => setHead({ ...head, intro: e.target.value })} />
          </div>
          {field("buttonLabel", "Button text (leave empty to hide)", 40, "Shop henna cones")}
          {field("buttonLink", "Button link", 300, "/collections/henna")}
        </div>
      </section>

      <section className="rounded-2xl border border-plum/10 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-plum">Designs</h2>
            <p className="text-xs text-charcoal-400">{tiles.length}/{limit} designs · {visible} shown on the homepage. JPG, PNG, WebP or AVIF up to 5 MB. Tip: drag a picture onto a card to replace it.</p>
          </div>
          <button type="button" className="btn-outline py-2" onClick={() => choose(null)} disabled={tiles.length >= limit || !!busy}>
            <Plus size={16} /> Add design
          </button>
        </div>

        {tiles.length === 0 ? (
          <button type="button" onClick={() => choose(null)} className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-plum/15 py-14 text-plum hover:border-rose">
            <ImagePlus size={28} /> Add the first design
          </button>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tiles.map((t, i) => (
              <li key={t.id} className={clsx("flex flex-col overflow-hidden rounded-2xl border bg-ivory transition", t.visible ? "border-plum/10" : "border-dashed border-charcoal/20 opacity-70")}>
                <div
                  className="group relative aspect-[4/3] bg-blush"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    target.current = t.id;
                    onFile(e.dataTransfer.files[0]);
                  }}
                  title="Drop a picture here to replace it"
                >
                  <img src={t.image} alt={t.title} className="h-full w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded-full bg-wine/80 px-2 py-0.5 text-[11px] text-ivory">#{i + 1}</span>
                  {t.file && <span className="absolute right-2 top-2 rounded-full bg-rose px-2 py-0.5 text-[11px] font-medium text-ivory">New · not saved</span>}
                  {!t.visible && <span className="absolute inset-0 grid place-items-center bg-white/50 text-sm font-medium text-charcoal">Hidden</span>}
                  <button type="button" onClick={() => choose(t.id)} className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-plum shadow hover:bg-white">
                    <Upload size={13} /> Replace picture
                  </button>
                </div>
                {t.warn && <p className="bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800">{t.warn}</p>}
                <div className="grid gap-2 p-3">
                  <input aria-label="Title" className="input py-1.5 text-sm" maxLength={60} placeholder="Title" value={t.title} onChange={(e) => patch(t.id, { title: e.target.value })} />
                  <input aria-label="Caption" className="input py-1.5 text-sm" maxLength={80} placeholder="Caption (optional)" value={t.note} onChange={(e) => patch(t.id, { note: e.target.value })} />
                  <input aria-label="Link" className="input py-1.5 text-xs" maxLength={300} placeholder="/collections/henna" value={t.link} onChange={(e) => patch(t.id, { link: e.target.value })} />
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-xs text-charcoal-400">
                      <input type="checkbox" className="accent-plum" checked={t.tall} onChange={(e) => patch(t.id, { tall: e.target.checked })} /> Tall tile
                    </label>
                    <span className="flex items-center gap-0.5">
                      <button type="button" className="rounded-full p-1.5 text-charcoal-400 hover:bg-blush hover:text-plum disabled:opacity-30" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier"><ArrowUp size={15} /></button>
                      <button type="button" className="rounded-full p-1.5 text-charcoal-400 hover:bg-blush hover:text-plum disabled:opacity-30" onClick={() => move(i, 1)} disabled={i === tiles.length - 1} aria-label="Move later"><ArrowDown size={15} /></button>
                      <button type="button" className="rounded-full p-1.5 text-charcoal-400 hover:bg-blush hover:text-plum" onClick={() => patch(t.id, { visible: !t.visible })} aria-label={t.visible ? "Hide from homepage" : "Show on homepage"} title={t.visible ? "Hide" : "Show"}>
                        {t.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                      </button>
                      <button type="button" className="rounded-full p-1.5 text-charcoal-400 hover:bg-red-50 hover:text-red-600" onClick={() => remove(t)} aria-label="Delete design"><Trash2 size={15} /></button>
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-plum/10 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl text-plum">Preview</h2>
            <p className="text-xs text-charcoal-400">How the section will look on the homepage{dirty ? " once you save" : ""}.</p>
          </div>
          <a href="/#collections" target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs text-plum hover:underline">
            Open homepage <ExternalLink size={12} />
          </a>
        </div>
        {visible ? (
          <div className="pointer-events-none select-none">
            <HennaDesigns gallery={clean(head, tiles)} preview />
          </div>
        ) : (
          <p className="rounded-xl bg-blush px-4 py-6 text-center text-sm text-charcoal-400">All designs are hidden, so this section won’t appear on the homepage.</p>
        )}
      </section>

      {/* sticky save bar */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-plum/10 bg-white/95 p-3 shadow-lg backdrop-blur">
        <p className={clsx("min-w-0 flex-1 text-sm", msg ? (msg.ok ? "text-forest" : "text-red-600") : "text-charcoal-400")} role="status">
          {msg?.text ?? (dirty ? "You have unsaved changes." : "All changes saved.")}
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn-ghost py-2 text-sm" onClick={reset} disabled={!!busy}>
            {busy === "reset" ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />} Restore originals
          </button>
          <button type="button" className="btn-primary py-2" onClick={save} disabled={!!busy || !dirty}>
            {busy === "save" ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {busy === "save" ? "Saving…" : "Save gallery"}
          </button>
        </div>
      </div>
    </div>
  );
}
