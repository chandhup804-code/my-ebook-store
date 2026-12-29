import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Download, FileText, ShieldCheck, ShoppingCart, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Cover, Price, useBuy } from "@/components/ebook-card";
import { SitePage } from "@/components/site-shell";
import { ProductViewTracker } from "@/components/tracker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAccount } from "@/hooks/use-store";
import { addReview } from "@/lib/account.functions";
import { getEbook } from "@/lib/catalog.functions";

export const Route = createFileRoute("/ebook/$slug")({
  loader: async ({ params }) => {
    const data = await getEbook({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Ebook not found" }, { name: "robots", content: "noindex" }] };
    const { ebook } = loaderData;
    const description = ebook.description.slice(0, 155);
    return {
      meta: [
        { title: `${ebook.title} — ₹${ebook.finalPriceInr} | My Ebook Store` },
        { name: "description", content: description },
        { property: "og:title", content: ebook.title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: EbookPage,
  errorComponent: () => (
    <SitePage><p className="container-page py-24 text-center text-muted-foreground">This ebook could not load. Please refresh the page.</p></SitePage>
  ),
  notFoundComponent: () => (
    <SitePage>
      <div className="container-page py-24 text-center">
        <h1 className="text-2xl font-bold">Ebook not found</h1>
        <p className="mt-2 text-muted-foreground">It may have been removed or renamed.</p>
        <Button asChild className="mt-6"><Link to="/store">Back to the store</Link></Button>
      </div>
    </SitePage>
  ),
});

function ReviewForm({ ebookId }: { ebookId: string }) {
  const router = useRouter();
  const submit = useServerFn(addReview);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const mutation = useMutation({
    mutationFn: () => submit({ data: { ebookId, displayName: name, rating, body } }),
    onSuccess: (res) => {
      if (!res.ok) return void toast.error(res.error);
      toast.success("Thank you for your review.");
      setBody("");
      void router.invalidate();
    },
    onError: () => toast.error("Could not save your review. Please check the fields and try again."),
  });
  return (
    <form
      className="mt-6 space-y-3 rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
    >
      <p className="font-semibold">Write a review</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className="text-warning">
            <Star className={`size-6 ${n <= rating ? "fill-current" : "opacity-30"}`} />
          </button>
        ))}
      </div>
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={60} required />
      <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="What did you think of this ebook?" aria-label="Your review" maxLength={1500} required />
      <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Saving…" : "Post review"}</Button>
    </form>
  );
}

function EbookPage() {
  const { ebook, reviews } = Route.useLoaderData();
  const { inCart, addToCart } = useBuy(ebook);
  const { account } = useAccount();
  const owned = account?.ownedEbookIds.includes(ebook.id) ?? false;

  return (
    <SitePage>
      <ProductViewTracker ebookId={ebook.id} />
      <section className="container-page grid gap-10 py-12 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] md:py-16">
        <div className="mx-auto w-full max-w-[280px] animate-rise md:max-w-none">
          <Cover ebook={ebook} eager />
        </div>
        <div className="animate-rise">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{ebook.category}</Badge>
            {ebook.isDemo && <Badge className="bg-warning text-foreground hover:bg-warning">Demo listing — not a real product</Badge>}
          </div>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">{ebook.title}</h1>
          {ebook.author && <p className="mt-2 text-muted-foreground">by <span className="font-semibold text-foreground">{ebook.author}</span></p>}
          <div className="mt-6"><Price ebook={ebook} size="lg" /></div>
          <p className="mt-1 text-sm text-muted-foreground">PDF download · one-time payment</p>

          <div className="mt-6 flex flex-wrap gap-3">
            {owned ? (
              <Button asChild size="lg"><Link to="/account"><Download /> Go to my downloads</Link></Button>
            ) : (
              <>
                <Button asChild size="lg" className="bg-primary-gradient shadow-soft" onClick={addToCart}>
                  <Link to="/cart">Buy Now</Link>
                </Button>
                <Button size="lg" variant="outline" onClick={addToCart} disabled={inCart}>
                  {inCart ? <><Check /> In cart</> : <><ShoppingCart /> Add to cart</>}
                </Button>
              </>
            )}
            {ebook.sampleUrl && (
              <Button asChild size="lg" variant="ghost">
                <a href={ebook.sampleUrl} target="_blank" rel="noreferrer"><FileText /> Preview sample</a>
              </Button>
            )}
          </div>
          {!ebook.sampleUrl && <p className="mt-3 text-sm text-muted-foreground">No sample is available for this ebook yet.</p>}

          <div className="mt-8 border-t pt-6">
            <h2 className="text-lg font-bold">About this ebook</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">{ebook.description || "No description yet."}</p>
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 text-success" /> Your download unlocks after your UPI payment is confirmed.
          </p>
        </div>
      </section>

      <section className="container-page pb-8">
        <h2 className="text-2xl font-bold">Reviews from buyers</h2>
        {reviews.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed p-8 text-center text-muted-foreground">No reviews yet. Only customers who bought this ebook can review it.</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-xl border bg-card p-5">
                <div className="flex gap-0.5 text-warning" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < r.rating ? "fill-current" : "opacity-25"}`} />)}
                </div>
                <blockquote className="mt-3 text-sm leading-relaxed">{r.body}</blockquote>
                <figcaption className="mt-3 text-sm font-semibold">{r.displayName} <span className="font-normal text-muted-foreground">· verified buyer</span></figcaption>
              </figure>
            ))}
          </div>
        )}
        {owned && <ReviewForm ebookId={ebook.id} />}
      </section>
    </SitePage>
  );
}
