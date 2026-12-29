import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, Copy, Smartphone, XCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";
import { SignInControls } from "@/components/auth-buttons";
import { SitePage } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAccount, useSettings } from "@/hooks/use-store";
import { submitPaymentReference } from "@/lib/account.functions";
import { inr } from "@/lib/format";
import { orderCode } from "@/lib/orders";

export const Route = createFileRoute("/order/$orderId")({
  head: () => ({
    meta: [
      { title: "Pay for your order | My Ebook Store" },
      { name: "description", content: "Pay for your ebook order with any UPI app." },
      { property: "og:title", content: "Pay for your order" },
      { property: "og:description", content: "Pay for your ebook order with any UPI app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { orderId } = Route.useParams();
  const settings = useSettings();
  const { session, account, query } = useAccount();
  const queryClient = useQueryClient();
  const submit = useServerFn(submitPaymentReference);
  const [reference, setReference] = useState("");
  const order = account?.orders.find((o) => o.id === orderId);

  const send = useMutation({
    mutationFn: () => submit({ data: { orderId, reference } }),
    onSuccess: async (res) => {
      if (!res.ok) return void toast.error(res.error ?? "Could not save the transaction number.");
      toast.success("Thanks! We will confirm your payment shortly.");
      await queryClient.invalidateQueries({ queryKey: ["account"] });
    },
    onError: () => toast.error("Enter the UPI transaction number exactly as shown in your payment app."),
  });

  let body;
  if (!session) {
    body = (
      <div className="rounded-2xl border p-8 text-center">
        <p className="text-muted-foreground">Sign in to see this order.</p>
        <div className="mt-4 flex justify-center"><SignInControls callbackURL={`/order/${orderId}`} size="default" /></div>
      </div>
    );
  } else if (query.isPending) {
    body = <p className="text-muted-foreground">Loading your order…</p>;
  } else if (query.isError) {
    body = <p role="alert" className="text-destructive">Your order could not load. Please refresh the page.</p>;
  } else if (!order) {
    body = (
      <div className="rounded-2xl border p-8 text-center">
        <p className="text-muted-foreground">We could not find this order in your account.</p>
        <Button asChild className="mt-4"><Link to="/account">My purchases</Link></Button>
      </div>
    );
  } else {
    const code = orderCode(order.id);
    const upiLink = `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(settings.upiPayeeName || settings.storeName)}&am=${order.totalInr}.00&cu=INR&tn=${encodeURIComponent(`Order ${code}`)}`;
    const canPay = order.status === "pending" || order.status === "rejected";
    body = (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {order.status === "paid" && (
            <div className="flex items-start gap-3 rounded-2xl border border-success/40 bg-success/10 p-5">
              <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" />
              <div>
                <p className="font-bold">Payment confirmed</p>
                <p className="text-sm text-muted-foreground">Your ebooks are ready to download.</p>
                <Button asChild className="mt-3"><Link to="/account">Go to my downloads</Link></Button>
              </div>
            </div>
          )}
          {order.status === "awaiting_verification" && (
            <div className="flex items-start gap-3 rounded-2xl border bg-accent p-5">
              <Clock className="mt-0.5 size-6 shrink-0 text-primary" />
              <div>
                <p className="font-bold">We are checking your payment</p>
                <p className="text-sm text-muted-foreground">
                  Transaction number <span className="font-mono font-semibold text-foreground">{order.paymentReference}</span> received. Your download unlocks as soon as the payment is confirmed. This page does not unlock anything before that.
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => void query.refetch()}>Check status</Button>
              </div>
            </div>
          )}
          {order.status === "refunded" && <p className="rounded-2xl border p-5 font-semibold">This order was refunded.</p>}
          {order.status === "rejected" && (
            <div className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-5">
              <XCircle className="mt-0.5 size-6 shrink-0 text-destructive" />
              <div>
                <p className="font-bold">We could not match your payment</p>
                <p className="text-sm text-muted-foreground">Please check the transaction number and send it again, or contact support.</p>
              </div>
            </div>
          )}
          {canPay && (
            <>
              <div className="rounded-2xl border bg-card p-6">
                <h2 className="text-lg font-bold">Step 1 — Pay {inr(order.totalInr)} by UPI</h2>
                <div className="mt-5 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
                  <div className="mx-auto rounded-xl border bg-background p-3">
                    <QRCodeSVG value={upiLink} size={176} />
                  </div>
                  <div className="space-y-3 text-sm">
                    <p className="text-muted-foreground">Scan with PhonePe, Google Pay, Paytm or any UPI app. On a phone, tap the button instead.</p>
                    <Button asChild className="w-full sm:w-auto"><a href={upiLink}><Smartphone /> Open UPI app</a></Button>
                    <dl className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <dt className="text-muted-foreground">UPI ID:</dt>
                        <dd className="font-mono font-semibold">{settings.upiId}</dd>
                        <Button
                          variant="ghost" size="icon" className="size-7" aria-label="Copy UPI ID"
                          onClick={() => void navigator.clipboard.writeText(settings.upiId).then(() => toast.success("UPI ID copied"))}
                        ><Copy className="size-3.5" /></Button>
                      </div>
                      <div className="flex gap-2"><dt className="text-muted-foreground">Amount:</dt><dd className="font-semibold">{inr(order.totalInr)}</dd></div>
                      <div className="flex gap-2"><dt className="text-muted-foreground">Note:</dt><dd className="font-semibold">Order {code}</dd></div>
                    </dl>
                  </div>
                </div>
              </div>
              <form
                className="rounded-2xl border bg-card p-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  send.mutate();
                }}
              >
                <h2 className="text-lg font-bold">Step 2 — Enter your UPI transaction number</h2>
                <p className="mt-1 text-sm text-muted-foreground">After paying, your app shows a 12-digit UPI transaction number (UTR). Enter it so we can match your payment.</p>
                <div className="mt-4 max-w-sm space-y-2">
                  <Label htmlFor="utr">UPI transaction number</Label>
                  <Input id="utr" value={reference} onChange={(e) => setReference(e.target.value.replace(/\s/g, ""))} inputMode="numeric" maxLength={35} placeholder="e.g. 412345678901" required />
                </div>
                <Button type="submit" className="mt-4" disabled={send.isPending || reference.length < 8}>{send.isPending ? "Sending…" : "I have paid — confirm my order"}</Button>
              </form>
            </>
          )}
        </div>
        <aside className="h-fit rounded-2xl border bg-card p-6">
          <h2 className="text-lg font-bold">Order {code}</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-3"><span className="min-w-0 truncate">{i.title}</span><span className="shrink-0 font-semibold">{inr(i.priceInr)}</span></li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t pt-4 font-bold"><span>Total</span><span>{inr(order.totalInr)}</span></div>
        </aside>
      </div>
    );
  }

  return (
    <SitePage>
      <section className="container-page py-12">
        <h1 className="mb-8 text-3xl font-extrabold">Your order</h1>
        {body}
      </section>
    </SitePage>
  );
}
