import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SignInControls } from "@/components/auth-buttons";
import { Cover } from "@/components/ebook-card";
import { SitePage } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { useAccount, useSettings } from "@/hooks/use-store";
import { createOrder } from "@/lib/account.functions";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your cart | My Ebook Store" },
      { name: "description", content: "Review the ebooks in your cart and pay with any UPI app." },
      { property: "og:title", content: "Your cart" },
      { property: "og:description", content: "Review the ebooks in your cart and pay with any UPI app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const settings = useSettings();
  const { session, account } = useAccount();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const placeOrder = useServerFn(createOrder);
  const owned = new Set(account?.ownedEbookIds ?? []);
  const payable = cart.items.filter((i) => !owned.has(i.id));
  const total = payable.reduce((sum, i) => sum + i.priceInr, 0);

  const checkout = useMutation({
    mutationFn: () =>
      placeOrder({ data: { ebookIds: payable.map((i) => i.id), campaign: window.sessionStorage.getItem("ebook-store-campaign") } }),
    onSuccess: async (res) => {
      if (!res.ok) return void toast.error(res.error);
      cart.clear();
      await queryClient.invalidateQueries({ queryKey: ["account"] });
      void navigate({ to: "/order/$orderId", params: { orderId: res.orderId } });
    },
    onError: () => toast.error("Could not start your order. Please try again."),
  });

  return (
    <SitePage>
      <section className="container-page py-12">
        <h1 className="text-3xl font-extrabold">Your cart</h1>
        {!cart.ready ? (
          <p className="mt-8 text-muted-foreground">Loading your cart…</p>
        ) : cart.items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed p-12 text-center">
            <ShoppingCart className="mx-auto size-10 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">Your cart is empty.</p>
            <Button asChild className="mt-6"><Link to="/store">Browse ebooks</Link></Button>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <ul className="space-y-4">
              {cart.items.map((item) => (
                <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl border bg-card p-4">
                  <div className="w-16"><Cover ebook={item} /></div>
                  <div className="min-w-0">
                    <Link to="/ebook/$slug" params={{ slug: item.slug }} className="block truncate font-display font-bold hover:text-primary">{item.title}</Link>
                    {owned.has(item.id) ? (
                      <p className="text-sm font-semibold text-success">You already own this — not charged</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">{inr(item.priceInr)}</p>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => cart.remove(item.id)} aria-label={`Remove ${item.title}`}><Trash2 /></Button>
                </li>
              ))}
            </ul>
            <aside className="h-fit rounded-2xl border bg-card p-6">
              <h2 className="text-lg font-bold">Order summary</h2>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-muted-foreground">Total ({payable.length} ebook{payable.length === 1 ? "" : "s"})</span>
                <span className="font-display text-2xl font-bold">{inr(total)}</span>
              </div>
              <div className="mt-6">
                {!settings.upiId ? (
                  <p role="status" className="rounded-lg bg-accent p-4 text-sm font-semibold text-accent-foreground">
                    Online payments are not set up yet. Please check back soon or contact support.
                  </p>
                ) : !session ? (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Sign in or create an account so your ebooks are saved to you.</p>
                    <SignInControls callbackURL="/cart" size="default" />
                  </div>
                ) : payable.length === 0 ? (
                  <Button asChild className="w-full"><Link to="/account">Go to my downloads</Link></Button>
                ) : (
                  <Button className="w-full bg-primary-gradient shadow-soft" size="lg" disabled={checkout.isPending} onClick={() => checkout.mutate()}>
                    {checkout.isPending ? "Creating your order…" : "Continue to UPI payment"}
                  </Button>
                )}
              </div>
              <p className="mt-4 text-xs text-muted-foreground">You pay with PhonePe, Google Pay, Paytm or any UPI app. Your download unlocks once the payment is confirmed.</p>
            </aside>
          </div>
        )}
      </section>
    </SitePage>
  );
}
