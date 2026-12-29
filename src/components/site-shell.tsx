import { Link } from "@tanstack/react-router";
import { BookOpen, Mail, Menu, MessageCircle, ShoppingCart } from "lucide-react";
import { useState, type ReactNode } from "react";
import { AccountMenu } from "@/components/auth-buttons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSettings } from "@/hooks/use-store";
import { useCart } from "@/lib/cart";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/store", label: "Store" },
  { to: "/support", label: "Support" },
] as const;

export function whatsappLink(number: string, text: string): string | null {
  const digits = number.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

function Brand() {
  const { storeName } = useSettings();
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2 font-display text-lg font-bold tracking-tight">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-gradient text-primary-foreground shadow-soft">
        <BookOpen className="size-5" />
      </span>
      <span className="truncate">{storeName}</span>
    </Link>
  );
}

function CartButton() {
  const { items, ready } = useCart();
  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link to="/cart" aria-label={`Cart, ${ready ? items.length : 0} items`}>
        <ShoppingCart className="size-5" />
        {ready && items.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
            {items.length}
          </span>
        )}
      </Link>
    </Button>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-3">
        <div className="min-w-0 flex-1 md:flex-none"><Brand /></div>
        <nav className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-primary"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <CartButton />
        <div className="hidden md:block"><AccountMenu /></div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader><SheetTitle>Menu</SheetTitle></SheetHeader>
            <div className="flex flex-col gap-1 px-4">
              {NAV.map((n) => (
                <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-base font-semibold hover:bg-accent">
                  {n.label}
                </Link>
              ))}
              <Link to="/account" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-base font-semibold hover:bg-accent">My purchases</Link>
              <div className="mt-4 border-t pt-4"><AccountMenu /></div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

export function ContactButtons({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { whatsappNumber, supportEmail, storeName } = useSettings();
  const wa = whatsappLink(whatsappNumber, `Hi ${storeName}, I have a question about your ebooks.`);
  const outline = tone === "dark" ? "border-navy-foreground/30 bg-transparent text-navy-foreground hover:bg-navy-foreground/10 hover:text-navy-foreground" : "";
  return (
    <div className="flex flex-wrap gap-3">
      {wa && (
        <Button asChild className="bg-success text-primary-foreground hover:bg-success/90">
          <a href={wa} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp us</a>
        </Button>
      )}
      <Button asChild variant="outline" className={outline}>
        <Link to="/support"><Mail /> Contact support</Link>
      </Button>
      {supportEmail && (
        <Button asChild variant="outline" className={outline}>
          <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
        </Button>
      )}
    </div>
  );
}

export function SiteFooter() {
  const { storeName, tagline } = useSettings();
  return (
    <footer className="mt-20 bg-navy-deep text-navy-foreground">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-xl font-bold">{storeName}</p>
          <p className="mt-2 max-w-sm text-sm text-navy-muted">{tagline}</p>
          <div className="mt-5"><ContactButtons tone="dark" /></div>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Shop</p>
          <ul className="mt-3 space-y-2 text-navy-muted">
            <li><Link to="/store" className="hover:text-navy-foreground">All ebooks</Link></li>
            <li><Link to="/cart" className="hover:text-navy-foreground">Cart</Link></li>
            <li><Link to="/account" className="hover:text-navy-foreground">My purchases</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Help</p>
          <ul className="mt-3 space-y-2 text-navy-muted">
            <li><Link to="/support" className="hover:text-navy-foreground">Support</Link></li>
            <li><Link to="/privacy" className="hover:text-navy-foreground">Privacy policy</Link></li>
            <li><Link to="/terms" className="hover:text-navy-foreground">Terms and refund policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-foreground/10 py-5 text-center text-xs text-navy-muted">
        © {new Date().getFullYear()} {storeName}. All prices in ₹ INR.
      </div>
    </footer>
  );
}

export function SitePage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
