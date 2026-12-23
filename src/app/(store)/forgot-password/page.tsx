import { AuthShell } from "@/components/forms/AuthShell";
import { ForgotForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we'll send you a secure link to reset it.">
      <ForgotForm endpoint="/api/auth/forgot" backHref="/login" />
    </AuthShell>
  );
}
