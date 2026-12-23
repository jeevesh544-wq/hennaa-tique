import { prisma } from "@/lib/db";
import { requireUserPage } from "@/lib/auth";
import { AddressManager } from "@/components/account/AccountForms";

export const metadata = { title: "My Addresses" };

export default async function AddressesPage() {
  const user = await requireUserPage("/account/addresses");
  const addresses = await prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] });
  return (
    <div className="space-y-4">
      <h2 className="text-3xl">Saved addresses</h2>
      <AddressManager initial={addresses} />
    </div>
  );
}
