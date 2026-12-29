import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { SignInControls } from "@/components/auth-buttons";
import { SitePage } from "@/components/site-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/hooks/use-store";
import { getDownloadUrl } from "@/lib/account.functions";
import { inr } from "@/lib/format";
import { orderCode, STATUS_LABEL } from "@/lib/orders";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "My purchases | My Ebook Store" },
      { name: "description", content: "Download the ebooks you bought and see your order history." },
      { property: "og:title", content: "My purchases" },
      { property: "og:description", content: "Download the ebooks you bought and see your order history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function DownloadButton({ ebookId, title }: { ebookId: string; title: string }) {
  const getUrl = useServerFn(getDownloadUrl);
  const download = useMutation({
    mutationFn: () => getUrl({ data: { ebookId } }),
    onSuccess: (res) => {
      if ("error" in res) return void toast.error(res.error);
      const a = document.createElement("a");
      a.href = res.url;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
    onError: () => toast.error("Could not prepare your download. Please try again."),
  });
  return (
    <Button size="sm" disabled={download.isPending} onClick={() => download.mutate()} aria-label={`Download ${title}`}>
      <Download /> {download.isPending ? "Preparing…" : "Download PDF"}
    </Button>
  );
}

function AccountPage() {
  const { session, account, query } = useAccount();
  return (
    <SitePage>
      <section className="container-page py-12">
        <h1 className="text-3xl font-extrabold">My purchases</h1>
        {!session ? (
          <div className="mt-8 rounded-2xl border p-10 text-center">
            <p className="text-muted-foreground">Sign in to download your ebooks and see your orders.</p>
            <div className="mt-5 flex justify-center"><SignInControls callbackURL="/account" size="default" /></div>
          </div>
        ) : query.isPending ? (
          <p className="mt-8 text-muted-foreground">Loading your purchases…</p>
        ) : query.isError || !account ? (
          <p role="alert" className="mt-8 text-destructive">Your purchases could not load. Please refresh the page.</p>
        ) : (
          <>
            <h2 className="mt-10 text-xl font-bold">My ebooks</h2>
            {account.ownedEbookIds.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed p-10 text-center">
                <p className="text-muted-foreground">You have no ebooks yet. They appear here once a payment is confirmed.</p>
                <Button asChild className="mt-5"><Link to="/store">Browse ebooks</Link></Button>
              </div>
            ) : (
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {account.orders
                  .filter((o) => o.status === "paid")
                  .flatMap((o) => o.items)
                  .filter((i, idx, all) => i.ebookId && all.findIndex((x) => x.ebookId === i.ebookId) === idx)
                  .map((i) => (
                    <li key={i.ebookId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4">
                      <p className="truncate font-display font-bold">{i.title}</p>
                      {i.ebookId && <DownloadButton ebookId={i.ebookId} title={i.title} />}
                    </li>
                  ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted-foreground">Each download link is private to you and expires after 5 minutes. Come back here any time for a fresh one.</p>

            <h2 className="mt-12 text-xl font-bold">Order history</h2>
            {account.orders.length === 0 ? (
              <p className="mt-4 text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {account.orders.map((o) => (
                  <li key={o.id} className="rounded-xl border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">Order {orderCode(o.id)}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {o.items.map((i) => i.title).join(", ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={o.status === "paid" ? "default" : "secondary"}>{STATUS_LABEL[o.status] ?? o.status}</Badge>
                        <span className="font-display font-bold">{inr(o.totalInr)}</span>
                      </div>
                    </div>
                    {(o.status === "pending" || o.status === "rejected" || o.status === "awaiting_verification") && (
                      <Button asChild variant="outline" size="sm" className="mt-3">
                        <Link to="/order/$orderId" params={{ orderId: o.id }}>{o.status === "awaiting_verification" ? "View status" : "Complete payment"}</Link>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </SitePage>
  );
}
