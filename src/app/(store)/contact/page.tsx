import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { PageHero } from "@/components/ui";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata = { title: "Contact Us", description: "Get in touch with Hennaa Tique for orders, bridal bookings, custom nails and wholesale." };

export default async function ContactPage() {
  const { store } = await getSettings();
  const wa = store.whatsapp.replace(/[^\d]/g, "");
  return (
    <>
      <PageHero eyebrow="We'd love to hear from you" title="Contact Us" subtitle="Questions about an order, bridal bookings, custom nail sets or wholesale — we reply within one business day." />
      <div className="container-lux grid gap-10 py-14 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          {[
            [Mail, "Email", store.email, `mailto:${store.email}`],
            [Phone, "Phone", store.phone, `tel:${store.phone.replace(/\s/g, "")}`],
            [MessageCircle, "WhatsApp", store.whatsapp, `https://wa.me/${wa}`],
            [MapPin, "Studio", store.address, null],
          ].map(([I, l, v, h]) => {
            const Icon = I as typeof Mail;
            return (
              <div key={l as string} className="card flex items-center gap-4 p-5">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-cream text-gold-700"><Icon size={20} /></span>
                <span>
                  <span className="label mb-0">{l as string}</span>
                  {h ? <a href={h as string} className="text-brown hover:text-gold-700">{v as string}</a> : <span className="text-brown">{v as string}</span>}
                </span>
              </div>
            );
          })}
          <p className="text-sm text-charcoal-400">Customer support hours: Monday – Saturday, 10am – 7pm IST.</p>
        </div>
        <ContactForm />
      </div>
    </>
  );
}
