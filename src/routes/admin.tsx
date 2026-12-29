import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { BarChart3, BookOpen, Calculator, Inbox, Megaphone, PenLine, ReceiptText, Settings } from "lucide-react";
import { SignInControls } from "@/components/auth-buttons";
import { SiteHeader } from "@/components/site-shell";
import { useAccount } from "@/hooks/use-store";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin dashboard | My Ebook Store" },
      { name: "description", content: "Manage ebooks, orders, marketing and profits." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Analytics", icon: BarChart3, exact: true },
  { to: "/admin/ebooks", label: "Ebooks", icon: BookOpen, exact: false },
  { to: "/admin/orders", label: "Orders", icon: ReceiptText, exact: false },
  { to: "/admin/workspace", label: "Ebook workspace", icon: PenLine, exact: false },
  { to: "/admin/marketing", label: "Marketing", icon: Megaphone, exact: false },
  { to: "/admin/calculator", label: "Profit calculator", icon: Calculator, exact: false },
  { to: "/admin/messages", label: "Messages", icon: Inbox, exact: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, exact: false },
] as const;

function Gate({ title, text, signIn }: { title: string; text: string; signIn?: boolean }) {
  return (
    <div className="container-page max-w-lg py-24 text-center">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-3 text-muted-foreground">{text}</p>
      {signIn && <div className="mt-6 flex justify-center"><SignInControls callbackURL="/admin" size="default" /></div>}
    </div>
  );
}

function AdminLayout() {
  const { session, account, query } = useAccount();
  let content;
  if (!session) content = <Gate title="Admin sign-in" text="Sign in with the store owner's account to manage the store." signIn />;
  else if (query.isPending) content = <Gate title="Checking access…" text="One moment." />;
  else if (query.isError) content = <Gate title="Could not check access" text="Please refresh the page." />;
  else if (!account?.isAdmin) content = <Gate title="Admins only" text="This account does not have access to the admin dashboard." />;
  else {
    content = (
      <div className="container-page grid gap-6 py-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.exact }}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
            >
              <n.icon className="size-4" /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0"><Outlet /></div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-secondary/40">
      <SiteHeader />
      {content}
    </div>
  );
}
