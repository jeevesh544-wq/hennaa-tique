"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { useSession } from "@/store/session";
import { useCart } from "@/store/cart";
import { PasswordInput } from "@/components/forms/AuthForms";

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  if (!m) return null;
  return <p className={`rounded-xl px-3 py-2 text-sm ${m.ok ? "bg-forest/10 text-forest" : "bg-red-50 text-red-700"}`}>{m.text}</p>;
}

export function SignOutButton() {
  const signOut = useSession((s) => s.signOut);
  const replaceAll = useCart((s) => s.replaceAll);
  const router = useRouter();
  return (
    <button
      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-red-700 transition hover:bg-red-50"
      onClick={async () => {
        await signOut();
        replaceAll([]); // the cart stays saved on your account
        router.replace("/");
        router.refresh();
      }}
    >
      <LogOut size={18} /> Sign out
    </button>
  );
}

export function ProfileForm({ initial }: { initial: { name: string; phone: string | null; email: string } }) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api("/api/account/profile", { method: "PUT", body: { name, phone } });
          setM({ ok: true, text: "Profile updated." });
          router.refresh();
        } catch (err) {
          setM({ ok: false, text: (err as Error).message });
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pname">Full name</label>
          <input id="pname" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="pphone">Mobile</label>
          <input id="pphone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Email</label>
          <input className="input bg-cream/50" value={initial.email} disabled />
        </div>
      </div>
      <Msg m={m} />
      <button className="btn-primary">Save profile</button>
    </form>
  );
}

export function PasswordForm() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api("/api/account/password", { method: "PUT", body: { currentPassword: cur, newPassword: next } });
          setM({ ok: true, text: "Password changed. Other devices have been signed out." });
          setCur("");
          setNext("");
        } catch (err) {
          setM({ ok: false, text: (err as Error).message });
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cur">Current password</label>
          <PasswordInput id="cur" value={cur} onChange={setCur} autoComplete="current-password" />
        </div>
        <div>
          <label className="label" htmlFor="new">New password</label>
          <PasswordInput id="new" value={next} onChange={setNext} autoComplete="new-password" />
        </div>
      </div>
      <Msg m={m} />
      <button className="btn-outline">Change password</button>
    </form>
  );
}

type Address = { id: string; label: string; fullName: string; phone: string; line1: string; line2: string | null; city: string; state: string; country: string; postalCode: string; isDefault: boolean };
const BLANK = { label: "Home", fullName: "", phone: "", line1: "", line2: "", city: "", state: "", country: "India", postalCode: "", isDefault: false };

export function AddressManager({ initial }: { initial: Address[] }) {
  const [list, setList] = useState(initial);
  const [editing, setEditing] = useState<string | "new" | null>(initial.length ? null : "new");
  const [form, setForm] = useState<typeof BLANK>(BLANK);
  const [m, setM] = useState<{ ok: boolean; text: string } | null>(null);

  const refresh = async () => setList((await api<{ addresses: Address[] }>("/api/account/addresses")).addresses);

  const start = (a?: Address) => {
    setM(null);
    setEditing(a?.id ?? "new");
    setForm(a ? { ...a, line2: a.line2 ?? "" } : BLANK);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className="card p-5 text-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium text-brown">
                <MapPin size={14} /> {a.label} {a.isDefault && <span className="text-[10px] uppercase tracking-wider text-gold-700">Default</span>}
              </span>
              <span className="flex gap-1">
                <button className="p-1.5 text-charcoal-400 hover:text-brown" onClick={() => start(a)} aria-label="Edit address">
                  <Pencil size={15} />
                </button>
                <button
                  className="p-1.5 text-charcoal-400 hover:text-red-600"
                  aria-label="Delete address"
                  onClick={async () => {
                    if (!confirm("Delete this address?")) return;
                    await api(`/api/account/addresses/${a.id}`, { method: "DELETE" });
                    refresh();
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </span>
            </div>
            <p>{a.fullName} · {a.phone}</p>
            <p className="text-charcoal-400">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} {a.postalCode}, {a.country}</p>
          </div>
        ))}
        {editing === null && list.length < 10 && (
          <button onClick={() => start()} className="flex min-h-32 items-center justify-center gap-2 rounded-3xl border border-dashed border-brown/25 text-sm text-charcoal-400 transition hover:border-gold hover:text-brown">
            <Plus size={16} /> Add a new address
          </button>
        )}
      </div>

      {editing && (
        <form
          className="card grid gap-4 p-6 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (editing === "new") await api("/api/account/addresses", { body: form });
              else await api(`/api/account/addresses/${editing}`, { method: "PUT", body: form });
              await refresh();
              setEditing(null);
              setM({ ok: true, text: "Address saved." });
            } catch (err) {
              setM({ ok: false, text: (err as Error).message });
            }
          }}
        >
          <h3 className="text-xl sm:col-span-2">{editing === "new" ? "New address" : "Edit address"}</h3>
          {(
            [
              ["label", "Label (Home, Work…)"],
              ["fullName", "Full name"],
              ["phone", "Mobile number"],
              ["postalCode", "Postal code"],
              ["line1", "Address line 1"],
              ["line2", "Address line 2 (optional)"],
              ["city", "City"],
              ["state", "State"],
              ["country", "Country"],
            ] as const
          ).map(([k, l]) => (
            <div key={k} className={k === "line1" || k === "line2" ? "sm:col-span-2" : ""}>
              <label className="label" htmlFor={`a-${k}`}>{l}</label>
              <input id={`a-${k}`} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} required={k !== "line2"} />
            </div>
          ))}
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="accent-brown" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} /> Make this my default address
          </label>
          <div className="flex gap-3 sm:col-span-2">
            <button className="btn-primary">Save address</button>
            {list.length > 0 && (
              <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
      <Msg m={m} />
    </div>
  );
}
