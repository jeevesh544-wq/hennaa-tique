import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { AdminTitle } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/admin/kit";
import { moderateReview } from "../../actions";
import { Badge, Stars } from "@/components/ui";

export const metadata = { title: "Reviews" };

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdminPage("MANAGER");
  const { show } = await searchParams;
  const reviews = await prisma.review.findMany({
    where: show === "hidden" ? { isApproved: false } : show === "live" ? { isApproved: true } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { product: { select: { name: true, slug: true } }, user: { select: { name: true, email: true } } },
  });
  return (
    <div>
      <AdminTitle title="Customer reviews" subtitle="Publish, hide or delete reviews. Ratings are recalculated automatically." />
      <div className="mb-4 flex gap-2 text-xs">
        {[["", "All"], ["hidden", "Awaiting / hidden"], ["live", "Published"]].map(([k, l]) => (
          <Link key={k} href={k ? `/admin/reviews?show=${k}` : "/admin/reviews"} className={`rounded-full px-4 py-1.5 ${(show ?? "") === k ? "bg-brown text-ivory" : "bg-white ring-1 ring-brown/15"}`}>{l}</Link>
        ))}
      </div>
      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r.id} className="rounded-2xl border border-brown/10 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Stars value={r.rating} />
                <Link href={`/product/${r.product.slug}`} target="_blank" className="text-sm font-medium text-brown hover:underline">{r.product.name}</Link>
                <Badge tone={r.isApproved ? "green" : "gold"}>{r.isApproved ? "Published" : "Hidden"}</Badge>
                {r.verifiedPurchase && <Badge tone="green">Verified</Badge>}
              </div>
              <span className="text-xs text-charcoal-400">{r.user.name} · {r.user.email} · {formatDate(r.createdAt)}</span>
            </div>
            {r.title && <p className="mt-2 font-medium">{r.title}</p>}
            <p className="mt-1 text-sm text-charcoal-400">{r.comment}</p>
            <div className="mt-3 flex gap-2">
              {(r.isApproved ? ["hide", "delete"] : ["approve", "delete"]).map((op) => (
                <ActionForm key={op} action={moderateReview} confirm={op === "delete" ? "Delete this review permanently?" : undefined}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="op" value={op} />
                  <Submit variant={op === "delete" ? "danger" : "outline"} className="py-1 text-xs">{op === "approve" ? "Publish" : op === "hide" ? "Hide" : "Delete"}</Submit>
                </ActionForm>
              ))}
            </div>
          </div>
        ))}
        {reviews.length === 0 && <p className="text-sm text-charcoal-400">No reviews here.</p>}
      </div>
    </div>
  );
}
