import Link from "next/link";
import Image from "next/image";
import { Leaf, HandHeart, Globe2, Sparkles } from "lucide-react";
import { PageHero } from "@/components/ui";
import { Reveal } from "@/components/motion";

export const metadata = {
  title: "About Us",
  description: "The story behind Hennaa Tique — organic henna and hand-finished press-on nails crafted in small batches.",
};

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="Our story" title="Beauty in every detail" subtitle="A small studio with a big love for tradition, craft and the women who wear our work." />
      <section className="container-lux grid items-center gap-12 py-16 md:grid-cols-2">
        <Reveal className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-[3rem] bg-ivory shadow-luxe">
          <Image src="/brand/logo.png" alt="Hennaa Tique" fill sizes="400px" className="object-contain p-10" />
        </Reveal>
        <Reveal delay={0.1} className="prose-lux">
          <h2>From one cone to a boutique</h2>
          <p>
            Hennaa Tique began at a kitchen table, mixing fresh henna for family weddings. Friends asked for cones, then friends of friends — and soon brides from
            across the world. We never stopped making it the way we started: fresh, organic and by hand.
          </p>
          <p>
            Our press-on nails grew from the same idea. Brides wanted nails that matched their mehndi, so we began hand-painting sets in our studio. Today every
            set is shaped, painted and finished by our artists, then packed with everything you need for a salon-quality application at home.
          </p>
          <p>Whether it is your wedding day or an ordinary Tuesday, we believe you deserve something made with care.</p>
        </Reveal>
      </section>
      <section className="bg-cream py-16">
        <div className="container-lux grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Leaf, "Organic always", "Triple-sifted Rajasthani henna, essential oils and sugar. No PPD, no chemicals, ever."],
            [HandHeart, "Made by hand", "Every cone is rolled and every nail set is finished by a real artist in our studio."],
            [Sparkles, "Made fresh", "Henna is mixed in small batches and dispatched within days of making."],
            [Globe2, "Shipped worldwide", "From Chennai to London to Dubai — packed carefully to arrive fresh."],
          ].map(([I, t, d], i) => {
            const Icon = I as typeof Leaf;
            return (
              <Reveal key={t as string} delay={i * 0.08} className="card p-6">
                <Icon className="text-gold-700" />
                <h3 className="mt-3 text-xl">{t as string}</h3>
                <p className="mt-2 text-sm text-charcoal-400">{d as string}</p>
              </Reveal>
            );
          })}
        </div>
      </section>
      <section className="container-lux py-16 text-center">
        <h2 className="text-3xl">Ready to find your favourite?</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link href="/collections/henna" className="btn-primary">Shop Henna</Link>
          <Link href="/collections/press-on-nails" className="btn-outline">Shop Press-On Nails</Link>
        </div>
      </section>
    </>
  );
}
