import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { EbookCard } from "@/components/ebook-card";
import { SitePage } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCatalog } from "@/lib/catalog.functions";

export const Route = createFileRoute("/store")({
  validateSearch: (s: Record<string, unknown>): { q?: string; category?: string } => {
    const q = s["q"];
    const category = s["category"];
    return {
      ...(typeof q === "string" && q ? { q: q.slice(0, 80) } : {}),
      ...(typeof category === "string" && category ? { category: category.slice(0, 60) } : {}),
    };
  },
  loader: () => getCatalog(),
  head: () => ({
    meta: [
      { title: "Ebook Store — all ebooks | My Ebook Store" },
      { name: "description", content: "Browse every ebook by category, search by title or author, and buy with any UPI app. Prices in ₹ INR." },
      { property: "og:title", content: "Ebook Store — all ebooks" },
      { property: "og:description", content: "Browse every ebook by category and buy with any UPI app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Store,
  errorComponent: () => (
    <SitePage><p className="container-page py-24 text-center text-muted-foreground">The store could not load. Please refresh the page.</p></SitePage>
  ),
  notFoundComponent: () => <SitePage><p className="container-page py-24 text-center">Page not found.</p></SitePage>,
});

function Store() {
  const { ebooks } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const q = search.q ?? "";
  const categories = [...new Set(ebooks.map((e) => e.category))].sort();
  const term = q.trim().toLowerCase();
  const filtered = ebooks.filter(
    (e) =>
      (!search.category || e.category === search.category) &&
      (!term || `${e.title} ${e.author} ${e.category} ${e.description}`.toLowerCase().includes(term)),
  );
  const setCategory = (category: string | null) =>
    void navigate({ to: ".", search: { ...(q ? { q } : {}), ...(category ? { category } : {}) }, replace: true });

  return (
    <SitePage>
      <section className="bg-hero text-navy-foreground">
        <div className="container-page py-12">
          <h1 className="text-3xl font-extrabold sm:text-4xl">Ebook store</h1>
          <p className="mt-2 text-navy-muted">All prices in ₹ INR. Pay with any UPI app.</p>
          <div className="relative mt-6 max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) =>
                void navigate({
                  to: ".",
                  search: { ...(e.target.value ? { q: e.target.value } : {}), ...(search.category ? { category: search.category } : {}) },
                  replace: true,
                })
              }
              placeholder="Search by title, author or topic"
              aria-label="Search ebooks"
              className="h-11 bg-background pl-9 text-foreground"
            />
          </div>
        </div>
      </section>
      <section className="container-page py-10">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <Button size="sm" variant={search.category ? "outline" : "default"} onClick={() => setCategory(null)}>All</Button>
          {categories.map((c) => (
            <Button key={c} size="sm" variant={search.category === c ? "default" : "outline"} onClick={() => setCategory(c)}>{c}</Button>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">{filtered.length} ebook(s)</p>
        {filtered.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed p-12 text-center text-muted-foreground">No ebooks match your search. Try a different word or category.</p>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{filtered.map((e) => <EbookCard key={e.id} ebook={e} />)}</div>
        )}
      </section>
    </SitePage>
  );
}
