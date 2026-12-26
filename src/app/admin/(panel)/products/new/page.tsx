import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { categoryOptions } from "@/lib/admin-data";
import { AdminTitle } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  await requireAdminPage("MANAGER");
  const categories = await categoryOptions();
  return (
    <div>
      <AdminTitle title="New product" action={<Link href="/admin/products" className="btn-ghost">← All products</Link>} />
      <ProductForm
        categories={categories}
        initial={{ name: "", slug: "", sku: "", shortDescription: "", description: "", price: "", salePrice: "", stock: "0", categoryId: "", tags: "", isFeatured: false, isBestSeller: false, isActive: true, weightGrams: "", customNailsEnabled: false, customNailsInstructions: "", images: [], variants: [] }}
      />
    </div>
  );
}
