"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { api } from "@/lib/api-client";
import { PasswordInput } from "@/components/forms/AuthForms";

export function AdminLoginForm() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api("/api/admin-auth/login", { body: { identifier, password } });
          router.replace("/admin");
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <div>
        <label className="label" htmlFor="id">Username or email</label>
        <input id="id" className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
      </div>
      <div>
        <label className="label" htmlFor="pw">Password</label>
        <PasswordInput id="pw" value={password} onChange={setPassword} autoComplete="current-password" />
      </div>
      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <button className="btn-primary w-full py-3.5" disabled={busy}>
        <ShieldCheck size={16} /> {busy ? "Verifying…" : "Sign in securely"}
      </button>
      <p className="text-center text-sm">
        <Link href="/admin/forgot-password" className="text-brown underline decoration-gold underline-offset-4">Forgot password?</Link>
      </p>
    </form>
  );
}
