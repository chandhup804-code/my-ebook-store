import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ContactButtons, SitePage } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendSupportMessage } from "@/lib/catalog.functions";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support | My Ebook Store" },
      { name: "description", content: "Need help with an order, a payment or a download? Send us a message." },
      { property: "og:title", content: "Support | My Ebook Store" },
      { property: "og:description", content: "Need help with an order, a payment or a download? Send us a message." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupportPage,
});

function SupportPage() {
  const send = useServerFn(sendSupportMessage);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const mutation = useMutation({
    mutationFn: () => send({ data: form }),
    onSuccess: (res) => {
      if (!res.ok) return void toast.error("Your message could not be sent. Please try again.");
      setSent(true);
    },
    onError: () => toast.error("Please check your name, email and message, then try again."),
  });
  return (
    <SitePage>
      <section className="container-page grid gap-10 py-12 md:grid-cols-2">
        <div>
          <h1 className="text-3xl font-extrabold">Support</h1>
          <p className="mt-3 text-muted-foreground">Trouble with a payment or a download? Include your order number and UPI transaction number so we can help faster.</p>
          <div className="mt-6"><ContactButtons /></div>
        </div>
        {sent ? (
          <div className="flex items-start gap-3 rounded-2xl border bg-card p-6">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" />
            <div>
              <p className="font-bold">Message received</p>
              <p className="text-sm text-muted-foreground">Thank you. Your message has been saved for the store team.</p>
            </div>
          </div>
        ) : (
          <form
            className="space-y-4 rounded-2xl border bg-card p-6"
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate();
            }}
          >
            <div className="space-y-2"><Label htmlFor="s-name">Your name</Label><Input id="s-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} required /></div>
            <div className="space-y-2"><Label htmlFor="s-email">Email</Label><Input id="s-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} maxLength={255} required /></div>
            <div className="space-y-2"><Label htmlFor="s-msg">How can we help?</Label><Textarea id="s-msg" rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={3000} required /></div>
            <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Sending…" : "Send message"}</Button>
          </form>
        )}
      </section>
    </SitePage>
  );
}
