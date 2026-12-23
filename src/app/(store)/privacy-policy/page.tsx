import { LegalPage } from "@/components/LegalPage";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const { store } = await getSettings();
  return (
    <LegalPage title="Privacy Policy" updated="December 2026">
      <p>This policy explains how Hennaa Tique (“we”, “us”) collects, uses and protects your personal information when you use HennaaTique.com.</p>
      <h2>Information we collect</h2>
      <ul>
        <li>Account details: name, email address, mobile number and a securely hashed password.</li>
        <li>Order details: delivery addresses, items purchased and order history.</li>
        <li>Payment status from our payment partner Razorpay. We never receive or store your full card number, CVV, UPI PIN or bank credentials.</li>
        <li>Messages you send us through the contact form, and your email if you subscribe to our newsletter.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To process, deliver and support your orders, including email and SMS order updates.</li>
        <li>To manage your account, wishlist and saved addresses.</li>
        <li>To send newsletters only if you have subscribed — you can unsubscribe at any time.</li>
        <li>To prevent fraud and keep the website secure.</li>
      </ul>
      <h2>Sharing</h2>
      <p>We share only what is needed with trusted partners: Razorpay (payments), courier partners (delivery), and our email/SMS providers. We never sell your data.</p>
      <h2>Cookies</h2>
      <p>We use essential cookies to keep you signed in and to remember your cart. We do not use advertising cookies.</p>
      <h2>Your rights</h2>
      <p>You can view and update your details in My Account, or email us at {store.email} to request a copy or deletion of your data.</p>
      <h2>Contact</h2>
      <p>Questions about privacy? Email {store.email}.</p>
    </LegalPage>
  );
}
