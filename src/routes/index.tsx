import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Download, FileText, Search, ShieldCheck, Smartphone, Star } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Cover, EbookCard } from "@/components/ebook-card";
import { ContactButtons, SitePage } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSettings } from "@/hooks/use-store";
import { getCatalog } from "@/lib/catalog.functions";

export const Route = createFileRoute("/")({
  loader: () => getCatalog(),
  head: () => ({
    meta: [
      { title: "My Ebook Store — Practical ebooks for India, priced in ₹" },
      { name: "description", content: "Downloadable ebooks for students, job seekers and small businesses. Pay with any UPI app and download your PDF after confirmation." },
      { property: "og:title", content: "My Ebook Store — Practical ebooks for India, priced in ₹" },
      { property: "og:description", content: "Downloadable ebooks for students, job seekers and small businesses. Pay with any UPI app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
  errorComponent: () => (
    <SitePage><p className="container-page py-24 text-center text-muted-foreground">The store could not load. Please refresh the page.</p></SitePage>
  ),
  notFoundComponent: () => <SitePage><p className="container-page py-24 text-center">Page not found.</p></SitePage>,
});

function SectionTitle({ eyebrow, title, to }: { eyebrow: string; title: string; to?: boolean }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-bold sm:text-3xl">{title}</h2>
      </div>
      {to && (
        <Link to="/store" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          View all <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

function Home() {
  const { ebooks, reviews } = Route.useLoaderData();
  const { storeName, tagline } = useSettings();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const featured = ebooks.filter((e) => e.isFeatured);
  const shown = (featured.length > 0 ? featured : ebooks).slice(0, 4);
  const heroBooks = shown.slice(0, 3);
  const categories = [...new Set(ebooks.map((e) => e.category))].sort();
  const bestsellers = ebooks.filter((e) => e.salesCount > 0).sort((a, b) => b.salesCount - a.salesCount).slice(0, 4);
  const samples = ebooks.filter((e) => e.sampleUrl);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    void navigate({ to: "/store", search: term ? { q: term } : {} });
  };

  return (
    <SitePage>
      <section className="relative overflow-hidden bg-hero text-navy-foreground">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary-glow/25 blur-3xl" />
        <div className="container-page relative grid items-center gap-12 py-16 md:grid-cols-[1.1fr_0.9fr] md:py-24">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-navy-foreground/20 px-3 py-1 text-xs font-semibold text-navy-muted">
              <Smartphone className="size-3.5" /> Pay with PhonePe, Google Pay, Paytm or any UPI app
            </p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">
              Ebooks that help you <span className="text-primary-glow">study, get hired and grow</span>.
            </h1>
            <p className="mt-5 max-w-xl text-base text-navy-muted sm:text-lg">{tagline}</p>
            <form onSubmit={onSearch} className="mt-8 flex max-w-xl gap-2 rounded-xl bg-background p-2 shadow-book">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search ebooks by title, author or topic"
                  aria-label="Search ebooks"
                  className="border-0 pl-9 text-foreground shadow-none focus-visible:ring-0"
                />
              </div>
              <Button type="submit">Search</Button>
            </form>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-primary-gradient shadow-soft">
                <Link to="/store">Browse all ebooks <ArrowRight /></Link>
              </Button>
            </div>
          </div>
          <div className="relative mx-auto flex h-72 w-full max-w-md items-center justify-center sm:h-96">
            {heroBooks.map((b, i) => {
              const pos = ["-translate-x-[58%] -rotate-[9deg] scale-90", "z-10", "translate-x-[58%] rotate-[9deg] scale-90"];
              const cls = heroBooks.length === 1 ? "z-10" : heroBooks.length === 2 ? (i === 0 ? "-translate-x-[35%] -rotate-6" : "translate-x-[35%] rotate-6") : (pos[i === 0 ? 0 : i === 1 ? 1 : 2] ?? "");
              return (
                <Link
                  key={b.id}
                  to="/ebook/$slug"
                  params={{ slug: b.slug }}
                  className={`absolute w-40 transition-transform duration-500 hover:z-20 hover:-translate-y-2 sm:w-52 ${cls}`}
                >
                  <Cover ebook={b} eager />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-b bg-card">
        <div className="container-page grid gap-6 py-8 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Download only after payment", text: "Your ebook unlocks once your payment is confirmed." },
            { icon: Download, title: "Yours to keep", text: "Download purchased PDFs again any time from your account." },
            { icon: FileText, title: "Read a sample first", text: "Free sample pages where the author provides them." },
          ].map((f) => (
            <div key={f.title} className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary"><f.icon className="size-5" /></span>
              <div>
                <p className="font-semibold">{f.title}</p>
                <p className="text-sm text-muted-foreground">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-16">
        <SectionTitle eyebrow="Featured" title="Featured ebooks" to />
        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">New ebooks are coming soon.</p>
        ) : (
          <div className={`grid gap-6 sm:grid-cols-2 ${shown.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>{shown.map((e) => <EbookCard key={e.id} ebook={e} />)}</div>
        )}
      </section>

      {categories.length > 0 && (
        <section className="bg-secondary/60 py-16">
          <div className="container-page">
            <SectionTitle eyebrow="Categories" title="Browse by category" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((c) => (
                <Link
                  key={c}
                  to="/store"
                  search={{ category: c }}
                  className="group flex items-center justify-between rounded-xl border bg-card px-5 py-5 transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-soft"
                >
                  <div>
                    <p className="font-display text-lg font-bold">{c}</p>
                    <p className="text-sm text-muted-foreground">{ebooks.filter((e) => e.category === c).length} ebook(s)</p>
                  </div>
                  <ArrowRight className="size-5 text-primary transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container-page py-16">
        <SectionTitle eyebrow="Based on real sales" title="Bestselling ebooks" />
        {bestsellers.length === 0 ? (
          <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
            Bestsellers appear here once the first orders are confirmed. We never show made-up sales numbers.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{bestsellers.map((e) => <EbookCard key={e.id} ebook={e} />)}</div>
        )}
      </section>

      <section className="bg-secondary/60 py-16">
        <div className="container-page">
          <SectionTitle eyebrow="Try before you buy" title="Free ebook samples" />
          {samples.length === 0 ? (
            <p className="rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground">Free samples will be added soon.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {samples.map((e) => (
                <div key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl border bg-card p-4">
                  <div className="w-16"><Cover ebook={e} /></div>
                  <div className="min-w-0">
                    <p className="truncate font-display font-bold">{e.title}</p>
                    <p className="text-sm text-muted-foreground">Free sample pages (PDF)</p>
                    <Button asChild variant="outline" size="sm" className="mt-2">
                      <a href={e.sampleUrl ?? "#"} target="_blank" rel="noreferrer"><FileText /> Read sample</a>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="container-page py-16">
        <SectionTitle eyebrow="From genuine buyers" title="Customer reviews" />
        {reviews.length === 0 ? (
          <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
            No reviews yet. Only customers who bought an ebook can review it.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-xl border bg-card p-5">
                <div className="flex gap-0.5 text-warning" aria-label={`${r.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < r.rating ? "fill-current" : "opacity-25"}`} />)}
                </div>
                <blockquote className="mt-3 text-sm leading-relaxed">{r.body}</blockquote>
                <figcaption className="mt-4 text-sm">
                  <span className="font-semibold">{r.displayName}</span>
                  <span className="text-muted-foreground"> · verified buyer of {r.ebookTitle}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      <section className="container-page">
        <div className="rounded-3xl bg-hero px-6 py-12 text-navy-foreground sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">Questions before you buy?</h2>
          <p className="mt-2 max-w-xl text-navy-muted">Talk to {storeName}. We are happy to help you pick the right ebook or sort out a payment.</p>
          <div className="mt-6"><ContactButtons tone="dark" /></div>
        </div>
      </section>
    </SitePage>
  );
}
