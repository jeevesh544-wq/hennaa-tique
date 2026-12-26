"use client";
/* eslint-disable @next/next/no-img-element -- previews are local blob URLs or private, cookie-protected photos */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, CheckCircle2, FolderOpen, Images, Loader2, RotateCcw, Sparkles, Upload, X } from "lucide-react";
import clsx from "clsx";
import { useSession } from "@/store/session";
import type { CustomizationView } from "@/lib/nail-customizations";

export const MAX_PHOTOS = 5;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SOURCE_BYTES = 20 * 1024 * 1024; // what we accept from the device before resizing
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // what the server accepts
const MAX_SIDE = 2000;

type Photo = { key: string; preview: string; token?: string; status: "uploading" | "done" | "error"; error?: string; local: boolean };

const typeOf = (f: File) => {
  if (f.type) return f.type === "image/jpg" ? "image/jpeg" : f.type;
  const ext = f.name.split(".").pop()?.toLowerCase();
  return ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "";
};

/** Shrinks big phone photos before upload so they send quickly; small ones are sent as they are. */
async function prepare(file: File, type: string): Promise<Blob> {
  if (file.size <= 1.5 * 1024 * 1024) {
    const bmp = await createImageBitmap(file).catch(() => null);
    const small = bmp && Math.max(bmp.width, bmp.height) <= MAX_SIDE;
    bmp?.close();
    if (small) return file;
  }
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // flatten transparent PNGs
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const out = type === "image/webp" ? "image/webp" : "image/jpeg";
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("resize failed"))), out, 0.88));
}

export function CustomizeNailsModal({
  open,
  onClose,
  product,
  instructions,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  product: { id: string; name: string; slug: string };
  instructions: string;
  initial: CustomizationView | null;
  onSaved: (design: CustomizationView) => void;
}) {
  const user = useSession((s) => s.user);
  const loaded = useSession((s) => s.loaded);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  // Start from the saved design each time the popup opens.
  useEffect(() => {
    if (!open) return;
    setPhotos((initial?.images ?? []).map((i) => ({ key: i.token, preview: i.url, token: i.token, status: "done", local: false })));
    setNote(initial?.note ?? "");
    setError(null);
  }, [open, initial]);

  // Escape closes; the page behind doesn't scroll.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, saving, onClose]);

  const update = (key: string, patch: Partial<Photo>) => setPhotos((ps) => ps.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const upload = useCallback(async (key: string, file: File, type: string) => {
    try {
      const blob = await prepare(file, type);
      if (blob.size > MAX_UPLOAD_BYTES) throw new Error("This photo is too large even after resizing (max 4 MB).");
      const form = new FormData();
      const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
      form.append("file", blob, `design.${ext}`);
      const res = await fetch("/api/customizations/images", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed. Please try again.");
      update(key, { status: "done", token: data.token });
    } catch (e) {
      update(key, { status: "error", error: e instanceof Error && e.message !== "resize failed" ? e.message : "We couldn't read this photo. Please try another one." });
    }
  }, []);

  const addFiles = (list: FileList | File[] | null) => {
    if (!list) return;
    setError(null);
    const files = Array.from(list);
    const room = MAX_PHOTOS - photosRef.current.length;
    if (room <= 0) return setError(`You've already added ${MAX_PHOTOS} photos — remove one to add another.`);
    const problems: string[] = [];
    if (files.length > room) problems.push(`Only ${room} more photo${room === 1 ? "" : "s"} can be added (max ${MAX_PHOTOS}).`);
    const accepted: Photo[] = [];
    for (const file of files.slice(0, room)) {
      const type = typeOf(file);
      if (!ALLOWED.includes(type)) {
        problems.push(`“${file.name}” isn't a JPG, PNG or WebP image.`);
        continue;
      }
      if (file.size > MAX_SOURCE_BYTES) {
        problems.push(`“${file.name}” is larger than 20 MB.`);
        continue;
      }
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      accepted.push({ key, preview: URL.createObjectURL(file), status: "uploading", local: true });
      void upload(key, file, type);
    }
    if (accepted.length) setPhotos((ps) => [...ps, ...accepted]);
    if (problems.length) setError(problems.join(" "));
  };

  const removePhoto = (p: Photo) => {
    setPhotos((ps) => ps.filter((x) => x.key !== p.key));
    if (p.local) URL.revokeObjectURL(p.preview);
    // Photos uploaded in this session and never saved are deleted straight away.
    if (p.token && p.local) fetch(`/api/customizations/images?token=${encodeURIComponent(p.token)}`, { method: "DELETE" }).catch(() => undefined);
  };

  const retry = (p: Photo) => removePhoto(p);

  const uploading = photos.some((p) => p.status === "uploading");
  const ready = photos.filter((p) => p.status === "done" && p.token);
  const failed = photos.some((p) => p.status === "error");

  const save = async () => {
    setError(null);
    if (uploading) return setError("Please wait for your photos to finish uploading.");
    if (failed) return setError("Remove the photos that failed to upload, or try them again.");
    if (ready.length === 0) return setError("Please add at least one reference photo.");
    setSaving(true);
    try {
      const body = JSON.stringify({ productId: product.id, images: ready.map((p) => p.token), note: note.trim() || null });
      const res = await fetch(initial ? `/api/customizations/${initial.id}` : "/api/customizations", {
        method: initial ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save your design. Please try again.");
      photosRef.current.forEach((p) => p.local && URL.revokeObjectURL(p.preview));
      onSaved(data as CustomizationView);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save your design. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const full = photos.length >= MAX_PHOTOS;
  const pickers = [
    { ref: cameraRef, icon: Camera, label: "Take a Photo", hint: "Use your camera" },
    { ref: galleryRef, icon: Images, label: "Choose from Gallery", hint: "Photos on this device" },
    { ref: filesRef, icon: FolderOpen, label: "Upload Image", hint: "Browse your files" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-wine/50 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customize-title"
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-ivory shadow-2xl sm:rounded-3xl"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", damping: 26, stiffness: 260 }}
          >
            <header className="flex items-start gap-3 border-b border-plum/10 px-5 py-4 sm:px-6">
              <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose/15 text-rose-700">
                <Sparkles size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="customize-title" className="font-display text-2xl text-plum">Customize Your Nails</h2>
                <p className="truncate text-sm text-charcoal-400">{product.name}</p>
              </div>
              <button className="rounded-full p-2 text-charcoal-400 hover:bg-blush hover:text-plum" onClick={onClose} disabled={saving} aria-label="Close">
                <X size={20} />
              </button>
            </header>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6" data-lenis-prevent>
              {instructions.trim() && (
                <section className="rounded-2xl border border-rose/30 bg-blush/60 p-4">
                  <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-rose-700">How to send your design</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-charcoal">{instructions}</p>
                </section>
              )}

              {!loaded ? (
                <div className="grid h-32 place-items-center"><Loader2 className="animate-spin text-rose" /></div>
              ) : !user ? (
                <section className="rounded-2xl border border-plum/10 bg-white p-5 text-center">
                  <p className="text-sm text-charcoal-400">Please sign in to upload your design photos. They are kept private and saved with your order.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <Link className="btn-primary" href={`/login?next=${encodeURIComponent(`/product/${product.slug}?customize=1`)}`}>Sign in</Link>
                    <Link className="btn-ghost" href={`/register?next=${encodeURIComponent(`/product/${product.slug}?customize=1`)}`}>Create account</Link>
                  </div>
                </section>
              ) : (
                <>
                  <section
                    className={clsx("rounded-2xl border-2 border-dashed p-4 transition", dragging ? "border-rose bg-rose/5" : "border-plum/15 bg-white")}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      addFiles(e.dataTransfer.files);
                    }}
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-plum">Reference photos</h3>
                      <span className={clsx("rounded-full px-2.5 py-0.5 text-xs font-semibold", full ? "bg-plum text-ivory" : "bg-blush text-plum")} aria-live="polite">
                        {photos.length}/{MAX_PHOTOS}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {pickers.map(({ ref, icon: Icon, label, hint }) => (
                        <button
                          key={label}
                          type="button"
                          disabled={full || saving}
                          onClick={() => ref.current?.click()}
                          className="flex items-center gap-3 rounded-xl border border-plum/15 bg-ivory px-3 py-3 text-left transition hover:border-rose hover:bg-blush/50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-col sm:py-4 sm:text-center"
                        >
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-plum text-ivory"><Icon size={18} /></span>
                          <span>
                            <span className="block text-sm font-medium text-plum">{label}</span>
                            <span className="block text-xs text-charcoal-400">{hint}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                    <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
                    <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
                    <input ref={filesRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-charcoal-400">
                      <Upload size={12} /> JPG, JPEG, PNG or WebP · up to {MAX_PHOTOS} photos · you can also drag photos here
                    </p>

                    {photos.length > 0 && (
                      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
                        {photos.map((p, i) => (
                          <li key={p.key} className="relative aspect-square overflow-hidden rounded-xl border border-plum/10 bg-blush">
                            <img src={p.preview} alt={`Design photo ${i + 1}`} className={clsx("h-full w-full object-cover", p.status !== "done" && "opacity-50")} />
                            {p.status === "uploading" && (
                              <span className="absolute inset-0 grid place-items-center"><Loader2 className="animate-spin text-plum" size={22} aria-label="Uploading" /></span>
                            )}
                            {p.status === "error" && (
                              <span className="absolute inset-x-0 bottom-0 bg-red-600/90 p-1 text-center text-[10px] leading-tight text-white" title={p.error}>
                                Failed
                                <button type="button" onClick={() => retry(p)} className="ml-1 inline-flex items-center underline"><RotateCcw size={10} /> remove</button>
                              </span>
                            )}
                            {p.status === "done" && <CheckCircle2 size={16} className="absolute bottom-1.5 left-1.5 rounded-full bg-white text-forest" />}
                            <button
                              type="button"
                              onClick={() => removePhoto(p)}
                              disabled={saving}
                              className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-wine/80 text-white hover:bg-red-600"
                              aria-label={`Remove photo ${i + 1}`}
                            >
                              <X size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {photos.some((p) => p.status === "error") && (
                      <ul className="mt-2 space-y-0.5 text-xs text-red-600">
                        {photos.filter((p) => p.status === "error").map((p) => <li key={p.key}>{p.error}</li>)}
                      </ul>
                    )}
                  </section>

                  <div>
                    <label htmlFor="design-note" className="mb-1.5 block text-sm font-medium text-plum">Note for our nail artist <span className="font-normal text-charcoal-400">(optional)</span></label>
                    <textarea id="design-note" className="input min-h-20" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Shape, length, colours, anything we should know…" />
                  </div>
                </>
              )}

              {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            </div>

            {user && (
              <footer className="flex flex-col-reverse gap-2 border-t border-plum/10 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button className="btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
                <button className="btn-primary min-w-48" onClick={save} disabled={saving || uploading || ready.length === 0}>
                  {saving ? <><Loader2 size={18} className="animate-spin" /> Saving…</> : uploading ? <><Loader2 size={18} className="animate-spin" /> Uploading…</> : <><Sparkles size={18} /> Save Customization</>}
                </button>
              </footer>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
