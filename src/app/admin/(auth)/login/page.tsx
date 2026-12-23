import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { Logo } from "@/components/ui";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata = { title: "Admin sign in" };

export default async function AdminLoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");
  return (
    <div className="rounded-3xl bg-ivory p-8 shadow-2xl sm:p-10">
      <div className="mb-6 flex flex-col items-center text-center">
        <Logo size={96} />
        <h1 className="mt-2 text-2xl">Admin Console</h1>
        <p className="mt-1 text-xs uppercase tracking-[0.25em] text-charcoal-400">Authorised staff only</p>
      </div>
      <AdminLoginForm />
    </div>
  );
}
