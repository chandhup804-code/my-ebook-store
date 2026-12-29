import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Download, RotateCcw, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminHeading, LoadState, Stat } from "@/components/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { downloadCsv, must } from "@/lib/admin";
import { inr } from "@/lib/format";
import { orderCode, STATUS_LABEL } from "@/lib/orders";

export const Route = createFileRoute("/admin/orders")({ component: AdminOrders });

const COLUMNS = "id,email,status,total_inr,payment_reference,campaign_code,created_at,paid_at,refunded_at,order_items(title,price_inr)";
const PAGE = 50;

function AdminOrders() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"awaiting_verification" | "all">("awaiting_verification");
  const [email, setEmail] = useState("");
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);

  const orders = useQuery({
    queryKey: ["admin", "orders", filter, email, page],
    queryFn: async () => {
      let q = supabase.from("orders").select(COLUMNS, { count: "exact" }).order("created_at", { ascending: false }).order("id");
      if (filter !== "all") q = q.eq("status", filter);
      if (email.trim()) q = q.ilike("email", `%${email.trim().replace(/[%_]/g, "")}%`);
      const res = await q.range(page * PAGE, page * PAGE + PAGE - 1);
      return { rows: must(res), count: res.count ?? 0 };
    },
  });
  const totals = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => must(await supabase.rpc("admin_stats", { _days: 30 })) as unknown as { revenue: number; purchases: number; daily: { day: string; revenue: number }[] },
  });

  const act = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "confirm" | "reject" | "refund" }) => {
      if (action === "confirm") {
        if (!must(await supabase.rpc("confirm_order", { _order_id: id }))) throw new Error("This order was already handled.");
      } else if (action === "refund") {
        if (!must(await supabase.rpc("refund_order", { _order_id: id }))) throw new Error("Only paid orders can be marked refunded.");
      } else {
        const { error } = await supabase.from("orders").update({ status: "rejected" }).eq("id", id).eq("status", "awaiting_verification");
        if (error) throw new Error(error.message);
      }
      return action;
    },
    onSuccess: async (action) => {
      toast.success(action === "confirm" ? "Payment confirmed — the buyer can download now" : action === "refund" ? "Order marked as refunded" : "Payment marked as not matched");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (e) => toast.error(e.message),
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const rows: (string | number | null)[][] = [["Order", "Date (IST)", "Customer email", "Ebooks", "Total (INR)", "Status", "UPI transaction number", "Campaign", "Paid at", "Refunded at"]];
      for (let from = 0; ; from += 1000) {
        const batch = must(await supabase.from("orders").select(COLUMNS).order("created_at", { ascending: false }).order("id").range(from, from + 999));
        for (const o of batch) {
          rows.push([
            orderCode(o.id), new Date(o.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), o.email,
            o.order_items.map((i) => i.title).join("; "), o.total_inr, STATUS_LABEL[o.status] ?? o.status, o.payment_reference, o.campaign_code,
            o.paid_at ? new Date(o.paid_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : null,
            o.refunded_at ? new Date(o.refunded_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : null,
          ]);
        }
        if (batch.length === 0 || batch.length < 1000) break;
      }
      downloadCsv(`sales-report-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    } catch {
      toast.error("The report could not be created. Nothing was downloaded.");
    } finally {
      setExporting(false);
    }
  };

  const daily = totals.data?.daily ?? [];
  const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const weekAgo = new Date(Date.now() - 6 * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const sum = (from: string) => daily.filter((d) => d.day >= from).reduce((a, d) => a + d.revenue, 0);
  const pages = Math.max(1, Math.ceil((orders.data?.count ?? 0) / PAGE));

  return (
    <>
      <AdminHeading
        title="Orders and payments"
        text="Check each UPI transaction number against your bank or UPI app, then confirm. Buyers can download only after you confirm. To refund, send the money back from your UPI app first, then mark the order refunded here."
        action={<Button variant="outline" onClick={() => void exportCsv()} disabled={exporting}><Download /> {exporting ? "Preparing…" : "Export sales CSV"}</Button>}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Sales today" value={inr(sum(todayKey))} />
        <Stat label="Last 7 days" value={inr(sum(weekAgo))} />
        <Stat label="Last 30 days" value={inr(totals.data?.revenue ?? 0)} hint={`${totals.data?.purchases ?? 0} confirmed order(s)`} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant={filter === "awaiting_verification" ? "default" : "outline"} onClick={() => { setFilter("awaiting_verification"); setPage(0); }}>To confirm</Button>
        <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => { setFilter("all"); setPage(0); }}>All orders</Button>
        <Input value={email} onChange={(e) => { setEmail(e.target.value); setPage(0); }} placeholder="Find a customer by email" aria-label="Find a customer by email" className="max-w-xs bg-card" />
      </div>
      <LoadState pending={orders.isPending} error={orders.error} />
      {orders.data && orders.data.rows.length === 0 && (
        <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">{filter === "all" ? "No orders found." : "No payments are waiting for confirmation."}</p>
      )}
      <ul className="space-y-3">
        {orders.data?.rows.map((o) => (
          <li key={o.id} className="rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">Order {orderCode(o.id)} · <span className="font-display">{inr(o.total_inr)}</span></p>
                <p className="truncate text-sm text-muted-foreground">{o.email ?? "No email on account"} · {new Date(o.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</p>
                <p className="mt-1 text-sm">{o.order_items.map((i) => i.title).join(", ")}</p>
                {o.payment_reference && <p className="mt-1 text-sm">UPI transaction number: <span className="font-mono font-semibold">{o.payment_reference}</span></p>}
                {o.campaign_code && <p className="text-xs text-muted-foreground">Campaign: {o.campaign_code}</p>}
              </div>
              <Badge variant={o.status === "paid" ? "default" : "secondary"}>{STATUS_LABEL[o.status] ?? o.status}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(o.status === "awaiting_verification" || o.status === "rejected" || o.status === "pending") && (
                <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: "confirm" })}><Check /> Confirm payment received</Button>
              )}
              {o.status === "awaiting_verification" && (
                <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: "reject" })}><X /> Payment not found</Button>
              )}
              {o.status === "paid" && (
                <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ id: o.id, action: "refund" })}><RotateCcw /> Mark refunded</Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page + 1} of {pages}</span>
          <Button size="sm" variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </>
  );
}
