import { Logo } from "@/components/ui";
import { ForgotForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Admin password reset" };

export default function AdminForgotPage() {
  return (
    <div className="rounded-3xl bg-ivory p-8 shadow-2xl sm:p-10">
      <div className="mb-6 flex flex-col items-center text-center">
        <Logo size={80} />
        <h1 className="mt-2 text-2xl">Reset admin password</h1>
      </div>
      <ForgotForm endpoint="/api/admin-auth/forgot" backHref="/admin/login" />
    </div>
  );
}
