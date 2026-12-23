import Link from "next/link";
import { PageHero } from "@/components/ui";

export const metadata = { title: "FAQ", description: "Answers to common questions about Hennaa Tique henna, press-on nails, shipping, payments and returns." };

const FAQS: [string, [string, string][]][] = [
  ["Henna", [
    ["Is your henna really organic?", "Yes. Our cones contain only triple-sifted Rajasthani henna powder, essential oils (eucalyptus, cajeput, tea tree), lemon juice and organic sugar. We never use PPD, kerosene or any chemical dye."],
    ["How long does a cone stay fresh?", "Around 7 days at room temperature and up to 3 months in the freezer. Thaw a frozen cone for 30 minutes before use."],
    ["How do I get the darkest stain?", "Leave the paste on for 6–8 hours, seal with our lemon-sugar spray, avoid water for 12–24 hours and apply our aftercare balm. The stain deepens over 48 hours."],
    ["Do you offer a patch test?", "We always recommend a small patch test 24 hours before application, especially for sensitive skin."],
  ]],
  ["Press-on nails", [
    ["How long do press-on nails last?", "Up to 2 weeks with glue, or 1–3 days with adhesive tabs. With gentle removal you can reuse most sets 3–5 times."],
    ["How do I find my size?", "Every set includes 24 nails in 12 sizes. For bridal or custom sets you can add your exact measurements in the order notes."],
    ["Will they damage my natural nails?", "No — when removed by soaking in warm soapy water (never pulled off), our nails leave your natural nails healthy."],
  ]],
  ["Orders, payments & shipping", [
    ["Which payment methods do you accept?", "UPI, Google Pay, PhonePe, credit and debit cards and net banking through Razorpay, plus Cash on Delivery on eligible orders in India."],
    ["Do you ship internationally?", "Yes, we ship worldwide. International shipping is a flat fee shown at checkout and delivery usually takes 7–14 business days."],
    ["How can I track my order?", "Use the Track Order page with your order number and email, or open My Orders in your account."],
    ["Can I cancel my order?", "You can cancel from My Orders until it starts processing. Online payments are refunded automatically to the original method."],
  ]],
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.flatMap(([, qs]) => qs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero eyebrow="Help centre" title="Frequently Asked Questions" />
      <div className="container-lux max-w-3xl space-y-12 py-14">
        {FAQS.map(([group, qs]) => (
          <section key={group}>
            <h2 className="mb-4 text-2xl">{group}</h2>
            <div className="space-y-3">
              {qs.map(([q, a]) => (
                <details key={q} className="card group p-5 open:shadow-luxe">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-brown">
                    {q}
                    <span className="text-gold transition group-open:rotate-45">＋</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-charcoal-400">{a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <p className="text-center text-sm text-charcoal-400">
          Still have a question? <Link href="/contact" className="text-brown underline decoration-gold underline-offset-4">Contact us</Link>.
        </p>
      </div>
    </>
  );
}
