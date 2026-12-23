import Link from "next/link";
import { Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/ui";
import { NewsletterForm } from "@/components/forms/NewsletterForm";
import type { StoreSettings } from "@/lib/settings";

function PinterestIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.3-5.4s-.3-.7-.3-1.6c0-1.5.9-2.7 2-2.7.9 0 1.4.7 1.4 1.6 0 1-.6 2.4-.9 3.7-.3 1.1.6 2 1.7 2 2 0 3.5-2.1 3.5-5.2 0-2.7-2-4.6-4.8-4.6-3.3 0-5.2 2.5-5.2 5 0 1 .4 2.1.9 2.7.1.1.1.2.1.3l-.3 1.4c-.1.2-.2.3-.4.2-1.5-.7-2.4-2.8-2.4-4.6 0-3.7 2.7-7.2 7.8-7.2 4.1 0 7.3 2.9 7.3 6.8 0 4.1-2.6 7.4-6.2 7.4-1.2 0-2.3-.6-2.7-1.4l-.7 2.8c-.3 1-1 2.3-1.5 3.1A10 10 0 1 0 12 2Z" />
    </svg>
  );
}

export function Footer({ store }: { store: StoreSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-24 overflow-hidden bg-forest text-cream">
      <div className="pointer-events-none absolute inset-0 bg-mehndi opacity-40" />
      <div className="container-lux relative grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="inline-block rounded-full bg-ivory p-2 shadow-luxe">
            <Logo size={110} />
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/80">
            Hennaa Tique crafts organic henna and hand-finished press-on nails for brides, artists and everyday elegance — made fresh in small batches and delivered worldwide.
          </p>
          <div className="mt-6 flex gap-3">
            <a href={store.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-gold transition hover:bg-gold hover:text-forest">
              <Instagram size={18} />
            </a>
            <a href={store.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-gold transition hover:bg-gold hover:text-forest">
              <Facebook size={18} />
            </a>
            <a href={store.pinterest} target="_blank" rel="noopener noreferrer" aria-label="Pinterest" className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 text-gold transition hover:bg-gold hover:text-forest">
              <PinterestIcon />
            </a>
          </div>
        </div>

        <FooterCol title="Shop">
          <FooterLink href="/collections/henna">Shop Henna</FooterLink>
          <FooterLink href="/collections/press-on-nails">Shop Press-On Nails</FooterLink>
          <FooterLink href="/shop?filter=new">New Arrivals</FooterLink>
          <FooterLink href="/shop?filter=bestseller">Best Sellers</FooterLink>
          <FooterLink href="/shop?filter=sale">Offers</FooterLink>
        </FooterCol>

        <FooterCol title="Customer Support">
          <FooterLink href="/about">About the Brand</FooterLink>
          <FooterLink href="/track">Track Your Order</FooterLink>
          <FooterLink href="/shipping-returns">Shipping &amp; Returns</FooterLink>
          <FooterLink href="/faq">FAQ</FooterLink>
          <FooterLink href="/privacy-policy">Privacy Policy</FooterLink>
          <FooterLink href="/terms">Terms &amp; Conditions</FooterLink>
        </FooterCol>

        <FooterCol title="Contact">
          <p className="flex items-start gap-2 text-sm text-cream/80"><Mail size={16} className="mt-0.5 shrink-0 text-gold" /> <a href={`mailto:${store.email}`} className="hover:text-gold">{store.email}</a></p>
          <p className="flex items-start gap-2 text-sm text-cream/80"><Phone size={16} className="mt-0.5 shrink-0 text-gold" /> <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="hover:text-gold">{store.phone}</a></p>
          <p className="flex items-start gap-2 text-sm text-cream/80"><MapPin size={16} className="mt-0.5 shrink-0 text-gold" /> {store.address}</p>
          <FooterLink href="/contact">Contact form →</FooterLink>
        </FooterCol>
      </div>

      <div className="relative border-y border-gold/20 bg-forest-700/60">
        <div className="container-lux flex flex-col items-center justify-between gap-4 py-8 md:flex-row">
          <div>
            <p className="font-display text-xl text-gold">Join the Hennaa Tique circle</p>
            <p className="text-sm text-cream/70">New collections, bridal guides and members-only offers.</p>
          </div>
          <NewsletterForm dark />
        </div>
      </div>

      <div className="container-lux relative flex flex-col items-center justify-between gap-2 py-6 text-xs text-cream/60 sm:flex-row">
        <p>© {year} Hennaa Tique · HennaaTique.com · All rights reserved.</p>
        <p>Secure payments by Razorpay · UPI · Cards · Net Banking</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 font-display text-lg text-gold">{title}</h3>
      <div className="flex flex-col gap-2.5">{children}</div>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm text-cream/80 transition hover:translate-x-1 hover:text-gold">
      {children}
    </Link>
  );
}
