import Link from "next/link";
import { Heart, MapPin, Package, User, PackageSearch } from "lucide-react";
import { requireUserPage } from "@/lib/auth";
import { SignOutButton } from "@/components/account/AccountForms";
import { PageHero } from "@/components/ui";

export const metadata = { robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage("/account");
  const links = [
    { href: "/account", label: "My Account", icon: User },
    { href: "/account/orders", label: "My Orders", icon: Package },
    { href: "/account/addresses", label: "Addresses", icon: MapPin },
    { href: "/wishlist", label: "Wishlist", icon: Heart },
    { href: "/track", label: "Track an Order", icon: PackageSearch },
  ];
  return (
    <>
      <PageHero eyebrow={`Hello, ${user.name.split(" ")[0]}`} title="My Account" />
      <div className="container-lux grid gap-8 py-12 lg:grid-cols-[240px_1fr]">
        <nav className="card h-fit p-2 lg:sticky lg:top-28">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-brown transition hover:bg-cream">
              <l.icon size={18} className="text-gold-700" /> {l.label}
            </Link>
          ))}
          <SignOutButton />
        </nav>
        <div>{children}</div>
      </div>
    </>
  );
}
