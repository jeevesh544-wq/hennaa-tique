import { PageHero } from "@/components/ui";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <PageHero title={title} subtitle={`Last updated ${updated}`} />
      <article className="container-lux prose-lux max-w-3xl py-14">{children}</article>
    </>
  );
}
