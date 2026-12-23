"use client";
import { useState } from "react";
import { api } from "@/lib/api-client";

export function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card grid gap-4 p-6 sm:grid-cols-2 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await api<{ message: string }>("/api/contact", { body: f });
          setM({ ok: true, text: r.message });
          setF({ name: "", email: "", phone: "", subject: "", message: "" });
        } catch (err) {
          setM({ ok: false, text: (err as Error).message });
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <label className="label" htmlFor="c-name">Name</label>
        <input id="c-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      </div>
      <div>
        <label className="label" htmlFor="c-email">Email</label>
        <input id="c-email" type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
      </div>
      <div>
        <label className="label" htmlFor="c-phone">Phone (optional)</label>
        <input id="c-phone" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="c-subject">Subject</label>
        <input id="c-subject" className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} required />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="c-msg">Message</label>
        <textarea id="c-msg" className="input min-h-36" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} required minLength={10} />
      </div>
      {m && <p className={`rounded-xl px-3 py-2 text-sm sm:col-span-2 ${m.ok ? "bg-forest/10 text-forest" : "bg-red-50 text-red-700"}`}>{m.text}</p>}
      <button className="btn-primary sm:col-span-2" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
