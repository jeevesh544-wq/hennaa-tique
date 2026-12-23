import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/forms/AuthShell";
import { LoginForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/account");
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to check out faster, track orders and see your wishlist.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
