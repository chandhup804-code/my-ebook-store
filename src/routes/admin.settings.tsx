import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminHeading, LoadState, Panel } from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/settings")({ component: Settings });

const FIELDS = [
  { key: "store_name", label: "Store name", hint: "Shown in the header and footer.", max: 60 },
  { key: "tagline", label: "Tagline", hint: "One sentence under the home page headline.", max: 200 },
  { key: "upi_id", label: "Your UPI ID", hint: "For example yourname@okhdfcbank. Buyers pay to this ID. Checkout stays closed while this is empty.", max: 80 },
  { key: "upi_payee_name", label: "Name on your UPI account", hint: "Shown in the buyer's UPI app.", max: 80 },
  { key: "whatsapp_number", label: "WhatsApp number", hint: "10-digit Indian mobile number. Leave empty to hide the WhatsApp button.", max: 20 },
  { key: "support_email", label: "Support email", hint: "Leave empty to hide it.", max: 255 },
] as const;

type Key = (typeof FIELDS)[number]["key"];

function Settings() {
  const router = useRouter();
  const current = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("store_settings").select("*").maybeSingle();
      if (error || !data) throw new Error(error?.message ?? "Settings not found");
      return data;
    },
  });
  const [form, setForm] = useState<Record<Key, string> | null>(null);
  const loaded = current.data;
  useEffect(() => {
    if (!loaded) return;
    setForm((prev) => prev ?? {
      store_name: loaded.store_name, tagline: loaded.tagline, upi_id: loaded.upi_id, upi_payee_name: loaded.upi_payee_name,
      whatsapp_number: loaded.whatsapp_number, support_email: loaded.support_email,
    });
  }, [loaded]);

  const save = useMutation({
    mutationFn: async (values: Record<Key, string>) => {
      const clean = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])) as Record<Key, string>;
      if (!clean.store_name) throw new Error("The store needs a name.");
      if (clean.upi_id && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(clean.upi_id)) throw new Error("That does not look like a UPI ID (name@bank).");
      const { error } = await supabase.from("store_settings").update({ ...clean, updated_at: new Date().toISOString() }).eq("id", true);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Settings saved");
      await router.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <AdminHeading title="Store settings" text="Your store name, contact buttons and the UPI ID that receives payments." />
      <LoadState pending={current.isPending} error={current.error} />
      {form && (
        <Panel>
          <form
            className="grid gap-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(form);
            }}
          >
            {FIELDS.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={`st-${f.key}`}>{f.label}</Label>
                <Input id={`st-${f.key}`} value={form[f.key]} maxLength={f.max} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                <p className="text-xs text-muted-foreground">{f.hint}</p>
              </div>
            ))}
            <div className="sm:col-span-2"><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save settings"}</Button></div>
          </form>
        </Panel>
      )}
    </>
  );
}
