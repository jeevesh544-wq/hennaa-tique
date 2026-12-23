import { Suspense } from "react";
import { Logo } from "@/components/ui";
import { ResetForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Choose a new admin password" };

export default function AdminResetPage() {
  return (
    <div className="rounded-3xl bg-ivory p-8 shadow-2xl sm:p-10">
      <div className="mb-6 flex flex-col items-center text-center">
        <Logo size={80} />
        <h1 className="mt-2 text-2xl">Choose a new password</h1>
        <p className="mt-1 text-xs text-charcoal-400">At least 12 characters.</p>
      </div>
      <Suspense>
        <ResetForm endpoint="/api/admin-auth/reset" doneHref="/admin/login" minLength={12} />
      </Suspense>
    </div>
  );
}
