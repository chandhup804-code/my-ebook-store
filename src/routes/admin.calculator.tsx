import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminHeading, Panel, Stat } from "@/components/admin-ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inr } from "@/lib/format";
import { calculateProfit, type ProfitInput } from "@/lib/profit";

export const Route = createFileRoute("/admin/calculator")({ component: Calculator });

const FIELDS: { key: keyof ProfitInput; label: string; hint?: string }[] = [
  { key: "price", label: "Ebook selling price (₹)" },
  { key: "sales", label: "Number of sales" },
  { key: "feePercent", label: "Payment processing fee (%)", hint: "0 for direct UPI to your own ID." },
  { key: "feeFixed", label: "Fixed fee per sale (₹)" },
  { key: "taxPercent", label: "Applicable taxes (% of revenue)", hint: "Ask your accountant which rate applies to you." },
  { key: "advertising", label: "Advertising expenses (₹)" },
  { key: "refunds", label: "Refunds (₹)" },
  { key: "otherExpenses", label: "Other business expenses (₹)" },
];

function Calculator() {
  const [values, setValues] = useState<Record<keyof ProfitInput, string>>({
    price: "299", sales: "50", feePercent: "0", feeFixed: "0", taxPercent: "0", advertising: "2000", refunds: "0", otherExpenses: "500",
  });
  const input = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v) || 0])) as unknown as ProfitInput;
  const r = calculateProfit(input);
  return (
    <>
      <AdminHeading title="Profit calculator" text="Net profit = Revenue − fees − refunds − advertising − other expenses − applicable taxes. All amounts in ₹ INR." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Your numbers">
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={`c-${f.key}`}>{f.label}</Label>
                <Input id={`c-${f.key}`} type="number" min={0} step="any" inputMode="decimal" value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
                {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
              </div>
            ))}
          </div>
        </Panel>
        <div className="grid h-fit gap-4 sm:grid-cols-2">
          <Stat label="Gross revenue" value={inr(Math.round(r.revenue))} />
          <Stat label="Total expenses" value={inr(Math.round(r.totalExpenses))} hint={`Fees ${inr(Math.round(r.fees))} · Taxes ${inr(Math.round(r.taxes))}`} />
          <div className={`rounded-2xl p-4 sm:col-span-2 ${r.netProfit >= 0 ? "bg-hero text-navy-foreground" : "bg-destructive text-destructive-foreground"}`}>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Net profit</p>
            <p className="mt-2 font-display text-4xl font-extrabold">{inr(Math.round(r.netProfit))}</p>
          </div>
          <Stat label="Profit per sale" value={inr(Math.round(r.profitPerSale * 100) / 100)} />
          <Stat label="Break-even sales" value={r.breakEvenSales === null ? "Not reachable" : `${r.breakEvenSales} sale(s)`} hint="Sales needed to cover ads, refunds and other expenses" />
          <Stat label="Advertising cost per purchase" value={inr(Math.round(r.adCostPerPurchase * 100) / 100)} />
        </div>
      </div>
    </>
  );
}
