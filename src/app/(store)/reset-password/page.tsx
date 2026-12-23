import { Suspense } from "react";
import { AuthShell } from "@/components/forms/AuthShell";
import { ResetForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Reset password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password">
      <Suspense>
        <ResetForm endpoint="/api/auth/reset" doneHref="/account" />
      </Suspense>
    </AuthShell>
  );
}
