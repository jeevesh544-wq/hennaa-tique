import Link from "next/link";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-blush bg-mehndi p-8 text-center">
      <Logo size={140} />
      <h1 className="mt-4 text-5xl">Page not found</h1>
      <p className="mt-3 text-charcoal-400">The page you are looking for has moved or no longer exists.</p>
      <div className="mt-8 flex gap-4">
        <Link href="/" className="btn-primary">Back home</Link>
        <Link href="/shop" className="btn-outline">Shop all</Link>
      </div>
    </div>
  );
}
