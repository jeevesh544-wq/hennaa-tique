"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CheckCircle2, ImagePlus, RefreshCw, RotateCcw, Trash2, UploadCloud, X } from "lucide-react";
import { api } from "@/lib/api-client";
import { Monogram } from "@/components/brand/Logo";

const TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

type Pending = { file: File; url: string; width: number; height: number };

/** Admin → Branding: add, replace, preview and remove the company logo. */
export function LogoManager({ current, defaultLogo, storeName }: { current: string | null; defaultLogo: string; storeName: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState<null | "save" | "delete" | "restore">(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);

  // Free the local preview when it is replaced or the page closes.
  useEffect(() => () => { if (pending) URL.revokeObjectURL(pending.url); }, [pending]);

  const shown = pending?.url ?? current;

  const choose = (file: File | undefined) => {
    setMsg(null);
    if (!file) return;
    if (!TYPES.includes(file.type)) return setMsg({ ok: false, text: "Please choose a PNG, JPG, WebP or AVIF image." });
    if (file.size > MAX_BYTES) return setMsg({ ok: false, text: "That image is larger than 5 MB. Please use a smaller file." });
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => setPending({ file, url, width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setMsg({ ok: false, text: "That file couldn't be read as an image." });
    };
    img.src = url;
  };

  const saveUrl = async (logoUrl: string | null, done: string) => {
    await api("/api/admin/branding", { method: "PUT", body: { logoUrl } });
    setMsg({ ok: true, text: done });
    router.refresh();
  };

  const save = async () => {
    if (!pending) return;
    setBusy("save");
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("files", pending.file);
      fd.append("kind", "branding");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      await saveUrl(data.urls[0], current ? "Logo replaced. It now shows across the whole site." : "Logo added. It now shows across the whole site.");
      setPending(null);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!confirm(`Remove the company logo?\n\nThe store name "${storeName}" will be shown in its place until you upload a new logo.`)) return;
    setBusy("delete");
    setMsg(null);
    try {
      await saveUrl(null, "Logo removed. The store name is shown in its place.");
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    setBusy("restore");
    setMsg(null);
    try {
      await saveUrl(defaultLogo, "Original logo restored.");
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const lowRes = pending && Math.min(pending.width, pending.height) < 300;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {/* Left: current logo and actions */}
      <section className="rounded-2xl border border-plum/10 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl text-plum">Company logo</h2>
          {pending ? (
            <span className="rounded-full bg-rose/15 px-3 py-1 text-xs font-medium text-rose-700">Preview · not saved yet</span>
          ) : current ? (
            <span className="rounded-full bg-forest/10 px-3 py-1 text-xs font-medium text-forest">Live on the site</span>
          ) : (
            <span className="rounded-full bg-charcoal/5 px-3 py-1 text-xs font-medium text-charcoal-400">No logo · showing store name</span>
          )}
        </div>

        <div
          onDragOver={(e) => (e.preventDefault(), setDragging(true))}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            choose(e.dataTransfer.files?.[0]);
          }}
          className={clsx(
            "relative grid h-56 w-full place-items-center sm:h-64 overflow-hidden rounded-2xl border-2 border-dashed bg-[conic-gradient(#f6eef2_25%,#fff_0_50%,#f6eef2_0_75%,#fff_0)] bg-[length:24px_24px] transition",
            dragging ? "border-rose bg-rose/5" : "border-plum/15",
          )}
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- local previews (blob:) can't go through next/image
            <img src={shown} alt="Logo preview" className="max-h-[80%] max-w-[80%] object-contain" />
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} className="flex flex-col items-center gap-2 p-6 text-center text-sm text-charcoal-400 hover:text-plum">
              <UploadCloud size={36} className="text-rose" />
              <span className="font-medium text-plum">Upload a logo</span>
              <span>Drag an image here or click to choose</span>
            </button>
          )}
        </div>

        {pending && (
          <p className="mt-3 text-xs text-charcoal-400">
            {pending.file.name} · {pending.width}×{pending.height}px · {(pending.file.size / 1024).toFixed(0)} KB
            {lowRes && <span className="mt-1 block text-rose-700">This image is quite small and may look blurry. 500×500px or larger is best.</span>}
          </p>
        )}

        <input ref={fileRef} type="file" accept={TYPES.join(",")} hidden onChange={(e) => (choose(e.target.files?.[0]), (e.target.value = ""))} />

        {msg && (
          <p role="status" className={clsx("mt-4 flex items-start gap-2 rounded-xl px-3 py-2 text-sm", msg.ok ? "bg-forest/10 text-forest" : "bg-red-50 text-red-700")}>
            {msg.ok && <CheckCircle2 size={16} className="mt-0.5 shrink-0" />}
            {msg.text}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {pending ? (
            <>
              <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={save} disabled={!!busy}>
                <CheckCircle2 size={16} /> {busy === "save" ? "Saving…" : "Save logo"}
              </button>
              <button type="button" className="btn-outline flex-1 sm:flex-none" onClick={() => fileRef.current?.click()} disabled={!!busy}>
                <RefreshCw size={16} /> Choose another
              </button>
              <button type="button" className="btn-ghost" onClick={() => setPending(null)} disabled={!!busy}>
                <X size={16} /> Cancel
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={() => fileRef.current?.click()} disabled={!!busy}>
                {current ? <RefreshCw size={16} /> : <ImagePlus size={16} />} {current ? "Replace logo" : "Upload logo"}
              </button>
              {current && (
                <button type="button" className="btn flex-1 border border-red-200 text-red-700 hover:bg-red-50 sm:flex-none" onClick={remove} disabled={!!busy}>
                  <Trash2 size={16} /> {busy === "delete" ? "Removing…" : "Delete logo"}
                </button>
              )}
              {current !== defaultLogo && (
                <button type="button" className="btn-ghost" onClick={restore} disabled={!!busy}>
                  <RotateCcw size={16} /> {busy === "restore" ? "Restoring…" : "Restore original"}
                </button>
              )}
            </>
          )}
        </div>

        <ul className="mt-5 space-y-1 border-t border-plum/5 pt-4 text-xs text-charcoal-400">
          <li>• PNG, JPG, WebP or AVIF, up to 5 MB.</li>
          <li>• A square image, 500×500px or larger, works best.</li>
          <li>• A transparent or white background blends into the site.</li>
        </ul>
      </section>

      {/* Right: how it will look */}
      <section className="rounded-2xl border border-plum/10 bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl text-plum">How it will look</h2>
        <p className="mb-4 text-xs text-charcoal-400">{pending ? "Preview of your new logo. Nothing changes on the site until you save." : "Where your logo appears across the site."}</p>
        <div className="space-y-4">
          <Preview label="Website header">
            <div className="flex items-center gap-3 rounded-xl border border-plum/10 bg-ivory px-4 py-3">
              <Mark src={shown} name={storeName} size={48} />
              <span className="font-display text-lg text-plum">{storeName}</span>
              <span className="ml-auto hidden gap-4 text-xs text-charcoal-400 sm:flex">
                <span>Home</span>
                <span>Shop</span>
                <span>Contact</span>
              </span>
            </div>
          </Preview>
          <Preview label="Footer & admin menu">
            <div className="flex items-center gap-4 rounded-xl bg-wine px-4 py-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-ivory">
                <Mark src={shown} name={storeName} size={52} />
              </span>
              <span className="min-w-0 text-xs leading-relaxed text-blush/80">
                {storeName} crafts organic henna and hand-finished press-on nails.
              </span>
            </div>
          </Preview>
          <div className="grid gap-4 sm:grid-cols-2">
            <Preview label="Browser tab">
              <div className="flex items-center gap-2 rounded-t-xl border border-b-0 border-plum/10 bg-blush/50 px-3 py-2 text-xs text-charcoal">
                <Mark src={shown ?? defaultLogo} name={storeName} size={16} />
                <span className="truncate">{storeName} – Organic Henna</span>
              </div>
            </Preview>
            <Preview label="Order emails">
              <div className="grid place-items-center rounded-xl bg-blush px-3 py-3">
                <span className="grid h-14 w-28 place-items-center rounded-lg bg-white">
                  <Mark src={shown} name={storeName} size={44} />
                </span>
              </div>
            </Preview>
          </div>
        </div>
      </section>
    </div>
  );
}

function Preview({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal-400">{label}</p>
      {children}
    </div>
  );
}

function Mark({ src, name, size }: { src: string | null; name: string; size: number }) {
  if (!src) return <Monogram name={name} size={size} />;
  // eslint-disable-next-line @next/next/no-img-element -- also shows unsaved local previews
  return <img src={src} alt="" width={size} height={size} className="shrink-0 object-contain mix-blend-multiply" style={{ width: size, height: size }} />;
}
