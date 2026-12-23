import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/forms/AuthShell";
import { RegisterForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Create your account", robots: { index: false } };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/account");
  return (
    <AuthShell title="Create your account" subtitle="Join Hennaa Tique for faster checkout, order tracking and exclusive offers.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
