"use client";
import { useState } from "react";
import clsx from "clsx";
import { api } from "@/lib/api-client";

export function NewsletterForm({ dark }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ ok?: boolean; msg?: string; busy?: boolean }>({});
  return (
    <form
      className="w-full max-w-md"
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ busy: true });
        try {
          const r = await api<{ message: string }>("/api/newsletter", { body: { email } });
          setState({ ok: true, msg: r.message });
          setEmail("");
        } catch (err) {
          setState({ ok: false, msg: (err as Error).message });
        }
      }}
    >
      <div className={clsx("flex gap-2 rounded-full p-1.5", dark ? "bg-ivory/10 ring-1 ring-gold/30" : "bg-white ring-1 ring-brown/15")}>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          aria-label="Email address"
          className={clsx("flex-1 bg-transparent px-4 text-sm outline-none", dark ? "text-cream placeholder:text-cream/50" : "text-charcoal")}
        />
        <button className="btn-gold px-5 py-2.5" disabled={state.busy}>
          {state.busy ? "…" : "Subscribe"}
        </button>
      </div>
      {state.msg && <p className={clsx("mt-2 text-xs", state.ok ? (dark ? "text-gold" : "text-forest") : "text-red-400")}>{state.msg}</p>}
    </form>
  );
}
