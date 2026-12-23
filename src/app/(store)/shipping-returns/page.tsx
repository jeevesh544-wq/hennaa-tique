import { LegalPage } from "@/components/LegalPage";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/format";

export const metadata = { title: "Shipping & Returns Policy" };

export default async function ShippingPage() {
  const { checkout, store } = await getSettings();
  return (
    <LegalPage title="Shipping & Returns" updated="December 2026">
      <h2>Dispatch</h2>
      <p>Henna is made fresh and dispatched within 1–2 business days. Ready-made nail sets ship within 1–2 business days; custom nail sets within 7–10 business days.</p>
      <h2>Shipping within India</h2>
      <ul>
        <li>Free shipping on orders of {formatMoney(checkout.freeShippingThreshold)} or more; otherwise {formatMoney(checkout.domesticShippingFee)}.</li>
        <li>Delivery in 3–7 business days depending on your location.</li>
        <li>Cash on Delivery is available on eligible orders (a {formatMoney(checkout.codFee)} handling fee applies).</li>
      </ul>
      <h2>International shipping</h2>
      <p>We ship worldwide for a flat {formatMoney(checkout.internationalShippingFee)}. Delivery usually takes 7–14 business days. Customs duties and taxes, if any, are paid by the recipient.</p>
      <h2>Returns</h2>
      <ul>
        <li>For hygiene reasons, henna products cannot be returned once dispatched.</li>
        <li>Unopened, unused press-on nail sets can be returned within 7 days of delivery.</li>
        <li>Custom-designed sets are made to order and cannot be returned.</li>
      </ul>
      <h2>Damaged or wrong items</h2>
      <p>If anything arrives damaged or incorrect, email {store.email} within 48 hours with your order number and photos and we will send a replacement or refund.</p>
      <h2>Refunds</h2>
      <p>Approved refunds for online payments go back to the original payment method within 5–7 business days. Cash on Delivery refunds are made by bank transfer or UPI.</p>
    </LegalPage>
  );
}
