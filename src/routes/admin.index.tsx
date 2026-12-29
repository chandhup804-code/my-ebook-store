import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminHeading, LoadState, Panel, Stat } from "@/components/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { must } from "@/lib/admin";
import { inr } from "@/lib/format";

export const Route = createFileRoute("/admin/")({ component: Analytics });

interface Stats {
  visitors: number;
  product_views: number;
  purchases: number;
  revenue: number;
  refunds: number;
  ad_spend: number;
  daily: { day: string; revenue: number; orders: number }[];
  bestsellers: { title: string; sales: number; revenue: number }[];
  sources: { source: string; visitors: number }[];
}

/** Shown only while the store has no real visits or sales, and always labelled as sample. */
const SAMPLE: Stats = {
  visitors: 1240,
  product_views: 2180,
  purchases: 46,
  revenue: 13754,
  refunds: 299,
  ad_spend: 3500,
  daily: Array.from({ length: 14 }, (_, i) => ({ day: `Day ${i + 1}`, revenue: 500 + ((i * 37) % 9) * 180, orders: 2 + (i % 4) })),
  bestsellers: [
    { title: "Sample ebook A", sales: 21, revenue: 6279 },
    { title: "Sample ebook B", sales: 15, revenue: 2985 },
    { title: "Sample ebook C", sales: 10, revenue: 4490 },
  ],
  sources: [
    { source: "instagram", visitors: 520 },
    { source: "whatsapp", visitors: 310 },
    { source: "youtube", visitors: 240 },
    { source: "direct", visitors: 170 },
  ],
};

function Analytics() {
  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => must(await supabase.rpc("admin_stats", { _days: 30 })) as unknown as Stats,
  });
  const waiting = useQuery({
    queryKey: ["admin", "waiting-count"],
    queryFn: async () => {
      const { count, error } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "awaiting_verification");
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });

  if (!stats.data) return <><AdminHeading title="Business analytics" /><LoadState pending={stats.isPending} error={stats.error} /></>;
  const real = stats.data;
  const isSample = real.visitors === 0 && real.product_views === 0 && real.purchases === 0;
  const s = isSample ? SAMPLE : real;
  const profit = s.revenue - s.refunds - s.ad_spend;
  const conversion = s.visitors > 0 ? (s.purchases / s.visitors) * 100 : 0;
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const weekAgo = new Date(Date.now() - 6 * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const today = isSample ? 0 : s.daily.filter((d) => d.day === todayKey).reduce((a, d) => a + d.revenue, 0);
  const week = isSample ? 0 : s.daily.filter((d) => d.day >= weekAgo).reduce((a, d) => a + d.revenue, 0);
  const maxDay = Math.max(1, ...s.daily.map((d) => d.revenue));
  const maxSource = Math.max(1, ...s.sources.map((x) => x.visitors));

  return (
    <>
      <AdminHeading
        title="Business analytics"
        text="Last 30 days. Profit here is revenue minus refunds and advertising; use the profit calculator for fees and taxes."
        action={isSample ? <Badge className="bg-warning text-foreground hover:bg-warning">Sample data — not real</Badge> : <Badge>Real data</Badge>}
      />
      {(waiting.data ?? 0) > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-accent p-4">
          <p className="font-semibold">{waiting.data} payment(s) are waiting for you to confirm.</p>
          <Button asChild size="sm"><Link to="/admin/orders">Review payments</Link></Button>
        </div>
      )}
      {isSample && (
        <p className="mb-6 rounded-2xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
          Your store has no visits or sales yet, so the numbers below are <strong className="text-foreground">sample data</strong> to show what this page will look like. They are replaced by real numbers automatically.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Website visitors" value={s.visitors.toLocaleString("en-IN")} />
        <Stat label="Product views" value={s.product_views.toLocaleString("en-IN")} />
        <Stat label="Purchases" value={s.purchases.toLocaleString("en-IN")} />
        <Stat label="Conversion rate" value={`${conversion.toFixed(1)}%`} hint="Purchases ÷ visitors" />
        <Stat label="Revenue" value={inr(s.revenue)} hint={`Refunds: ${inr(s.refunds)}`} />
        <Stat label="Advertising spend" value={inr(s.ad_spend)} hint="From your campaigns" />
        <Stat label="Profit" value={inr(profit)} />
        <Stat label="Sales today / 7 days" value={isSample ? "—" : `${inr(today)} / ${inr(week)}`} hint={`30 days: ${inr(s.revenue)}`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Daily revenue" className="xl:col-span-2">
          {s.daily.length === 0 ? (
            <p className="text-sm text-muted-foreground">No confirmed sales in the last 30 days.</p>
          ) : (
            <div className="flex h-44 items-end gap-1.5" role="img" aria-label="Bar chart of daily revenue">
              {s.daily.map((d) => (
                <div key={d.day} className="group relative flex h-full min-w-0 max-w-12 flex-1 items-end" title={`${d.day}: ${inr(d.revenue)} · ${d.orders} order(s)`}>
                  <div className="w-full rounded-t-md bg-primary-gradient transition-opacity group-hover:opacity-80" style={{ height: `${Math.max(4, (d.revenue / maxDay) * 100)}%` }} />
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="Bestselling products">
          {s.bestsellers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sales yet.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {s.bestsellers.map((b) => (
                <li key={b.title} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <span className="truncate font-semibold">{b.title}</span>
                  <span className="text-muted-foreground">{b.sales} sold · {inr(b.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Traffic sources">
          {s.sources.length === 0 ? (
            <p className="text-sm text-muted-foreground">No visits yet.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {s.sources.map((x) => (
                <li key={x.source}>
                  <div className="flex justify-between"><span className="font-semibold capitalize">{x.source}</span><span className="text-muted-foreground">{x.visitors} visitors</span></div>
                  <div className="mt-1 h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-primary" style={{ width: `${(x.visitors / maxSource) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
