import { Link } from "@tanstack/react-router";
import { BookOpen, Check, ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import type { PublicEbook } from "@/lib/catalog.server";
import { inr } from "@/lib/format";

export function Cover({ ebook, className = "", eager = false }: { ebook: Pick<PublicEbook, "coverUrl" | "title">; className?: string; eager?: boolean }) {
  return (
    <div className={`relative aspect-[2/3] overflow-hidden rounded-lg bg-navy shadow-book ${className}`}>
      {ebook.coverUrl ? (
        <img
          src={ebook.coverUrl}
          alt={`Cover of ${ebook.title}`}
          width={400}
          height={600}
          loading={eager ? "eager" : "lazy"}
          {...(eager ? { fetchPriority: "high" as const } : {})}
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-3 bg-hero p-5 text-center text-navy-foreground">
          <BookOpen className="size-8 opacity-70" />
          <span className="font-display text-base font-bold leading-tight">{ebook.title}</span>
        </div>
      )}
      <span className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-linear-to-r from-navy-deep/40 to-transparent" />
    </div>
  );
}

export function Price({ ebook, size = "md" }: { ebook: Pick<PublicEbook, "priceInr" | "finalPriceInr" | "discountPercent">; size?: "md" | "lg" }) {
  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={`font-display font-bold text-foreground ${size === "lg" ? "text-3xl" : "text-xl"}`}>{inr(ebook.finalPriceInr)}</span>
      {ebook.discountPercent > 0 && (
        <>
          <span className="text-sm text-muted-foreground line-through">{inr(ebook.priceInr)}</span>
          <span className="text-xs font-bold text-success">{ebook.discountPercent}% off</span>
        </>
      )}
    </div>
  );
}

export function useBuy(ebook: PublicEbook) {
  const cart = useCart();
  const item = { id: ebook.id, slug: ebook.slug, title: ebook.title, priceInr: ebook.finalPriceInr, coverUrl: ebook.coverUrl };
  return { inCart: cart.ready && cart.has(ebook.id), addToCart: () => cart.add(item) };
}

export function EbookCard({ ebook }: { ebook: PublicEbook }) {
  const { inCart, addToCart } = useBuy(ebook);
  return (
    <article className="group flex flex-col rounded-2xl border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-soft">
      <Link to="/ebook/$slug" params={{ slug: ebook.slug }} className="block">
        <div className="relative mx-auto w-[72%] py-2 transition-transform duration-300 group-hover:scale-[1.03]">
          <Cover ebook={ebook} />
          {ebook.isDemo && <Badge className="absolute -right-3 top-4 bg-warning text-foreground hover:bg-warning">Demo listing</Badge>}
        </div>
      </Link>
      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">{ebook.category}</p>
        <Link to="/ebook/$slug" params={{ slug: ebook.slug }} className="mt-1 font-display text-lg font-bold leading-snug hover:text-primary">
          {ebook.title}
        </Link>
        {ebook.author && <p className="mt-1 text-sm text-muted-foreground">by {ebook.author}</p>}
        <div className="mt-3"><Price ebook={ebook} /></div>
        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
          <Button asChild onClick={addToCart}>
            <Link to="/cart">Buy Now</Link>
          </Button>
          <Button variant="outline" size="icon" onClick={addToCart} disabled={inCart} aria-label={inCart ? "In cart" : `Add ${ebook.title} to cart`}>
            {inCart ? <Check /> : <ShoppingCart />}
          </Button>
        </div>
      </div>
    </article>
  );
}
