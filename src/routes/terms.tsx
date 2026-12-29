import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { useSettings } from "@/hooks/use-store";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms and refund policy | My Ebook Store" },
      { name: "description", content: "Terms of use and the refund policy for ebooks bought from this store." },
      { property: "og:title", content: "Terms and refund policy" },
      { property: "og:description", content: "Terms of use and the refund policy for ebooks bought from this store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

function Terms() {
  const { storeName } = useSettings();
  return (
    <LegalPage title="Terms and refund policy">
      <p>By buying from {storeName} you agree to these terms.</p>
      <h2>What you buy</h2>
      <ul>
        <li>Ebooks are digital PDF files. Nothing is shipped.</li>
        <li>All prices are in Indian Rupees (₹ INR).</li>
        <li>Each purchase is for your personal use. Please do not resell or share the files publicly.</li>
      </ul>
      <h2>Payment and delivery</h2>
      <ul>
        <li>You pay by UPI and enter your UPI transaction number on the order page.</li>
        <li>Your download unlocks after we confirm the payment was received. This is a manual check and is not instant.</li>
        <li>Purchased ebooks stay available in your account under My purchases.</li>
      </ul>
      <h2>Refund policy</h2>
      <ul>
        <li>If you paid but did not receive access, or were charged twice, contact us with your order number and UPI transaction number and we will fix it or refund you.</li>
        <li>For other refund requests, contact support. Each request is reviewed individually.</li>
      </ul>
      <h2>Contact</h2>
      <p>Questions about these terms? Visit the <Link to="/support" className="font-semibold text-primary underline">support page</Link>.</p>
    </LegalPage>
  );
}
