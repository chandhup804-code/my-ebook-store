import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { useSettings } from "@/hooks/use-store";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy | My Ebook Store" },
      { name: "description", content: "What information this ebook store collects and how it is used." },
      { property: "og:title", content: "Privacy policy" },
      { property: "og:description", content: "What information this ebook store collects and how it is used." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  const { storeName, supportEmail } = useSettings();
  return (
    <LegalPage title="Privacy policy">
      <p>This page explains what {storeName} collects when you use this website and why.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details you give when you sign up: your email address and, if you add it, your name.</li>
        <li>Order details: the ebooks you buy, the amount, and the UPI transaction number you enter to confirm a payment.</li>
        <li>Messages you send through the support form.</li>
        <li>Basic visit information: a random identifier stored in your browser, the pages of ebooks you view and the website or campaign link you arrived from. It contains no name or contact details.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To confirm your payment and give you access to the ebooks you bought.</li>
        <li>To answer your support requests.</li>
        <li>To understand which ebooks and promotions are useful.</li>
      </ul>
      <h2>Payments</h2>
      <p>Payments are made in your own UPI app. We never see your UPI PIN, bank password or card details.</p>
      <h2>Sharing</h2>
      <p>We do not sell your personal information.</p>
      <h2>Your choices</h2>
      <p>You can ask us to correct or delete your account information{supportEmail ? <> by writing to {supportEmail}</> : <> through the support page</>}.</p>
    </LegalPage>
  );
}
