import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions" updated="December 2026">
      <p>By using HennaaTique.com and placing an order you agree to these terms.</p>
      <h2>Products</h2>
      <p>Henna is a natural product; stain colour varies with skin type, body temperature and aftercare. Product images are representative and hand-made items may vary slightly. Always do a patch test before use.</p>
      <h2>Pricing and payment</h2>
      <p>All prices are in Indian Rupees (INR) and include applicable taxes. Prices and availability may change without notice; the price charged is the one shown at checkout. Online payments are processed by Razorpay. Cash on Delivery is available on eligible orders at our discretion.</p>
      <h2>Orders</h2>
      <p>An order is confirmed once payment is received (or once a Cash on Delivery order is placed). We may cancel and fully refund an order if an item becomes unavailable or if we suspect fraud.</p>
      <h2>Coupons</h2>
      <p>Coupons cannot be exchanged for cash, cannot be combined unless stated, and may be withdrawn at any time.</p>
      <h2>Accounts</h2>
      <p>You are responsible for keeping your password confidential. We may suspend accounts that misuse the website.</p>
      <h2>Liability</h2>
      <p>To the extent allowed by law, our liability for any order is limited to the amount paid for that order.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India, and disputes are subject to the courts of Chennai, Tamil Nadu.</p>
    </LegalPage>
  );
}
