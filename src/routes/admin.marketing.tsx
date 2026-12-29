import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, MessageCircle, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminHeading, LoadState, Panel } from "@/components/admin-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSettings } from "@/hooks/use-store";
import { supabase } from "@/integrations/supabase/client";
import { must } from "@/lib/admin";
import { finalPrice, inr, slugify } from "@/lib/format";

export const Route = createFileRoute("/admin/marketing")({ component: Marketing });

const CHANNELS = [
  { key: "instagram", label: "Instagram Reels" },
  { key: "youtube", label: "YouTube Shorts" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "ads", label: "Facebook & Instagram ads" },
] as const;
type Channel = (typeof CHANNELS)[number]["key"];

function CopyBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border bg-background p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-sm font-bold">{title}</p>
        <Button size="sm" variant="outline" onClick={() => void navigator.clipboard.writeText(text).then(() => toast.success("Copied"))}><Copy /> Copy</Button>
      </div>
      <p className="whitespace-pre-line text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function Marketing() {
  const qc = useQueryClient();
  const settings = useSettings();
  const [ebookId, setEbookId] = useState<string>("");
  const [site, setSite] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [campaignChannel, setCampaignChannel] = useState<Channel>("instagram");
  useEffect(() => setSite(window.location.origin), []);

  const ebooks = useQuery({
    queryKey: ["admin", "ebooks-lite"],
    queryFn: async () => must(await supabase.from("ebooks").select("id,title,slug,price_inr,discount_percent,category,status").eq("status", "published").order("title").limit(500)),
  });
  const campaigns = useQuery({
    queryKey: ["admin", "campaigns"],
    queryFn: async () => must(await supabase.from("campaigns").select("*").order("created_at", { ascending: false }).limit(200)),
  });
  const ebook = ebooks.data?.find((e) => e.id === ebookId) ?? ebooks.data?.[0];
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const addCampaign = useMutation({
    mutationFn: async () => {
      if (!ebook) throw new Error("Pick an ebook first.");
      const code = `${slugify(campaignName).slice(0, 40)}-${crypto.randomUUID().slice(0, 4)}`;
      const { error } = await supabase.from("campaigns").insert({ name: campaignName.trim(), channel: campaignChannel, ebook_id: ebook.id, code });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      setCampaignName("");
      toast.success("Tracking link created");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const setSpend = useMutation({
    mutationFn: async ({ id, spend }: { id: string; spend: number }) => {
      const { error } = await supabase.from("campaigns").update({ ad_spend_inr: spend }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Ad spend saved");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const removeCampaign = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("campaigns").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });

  if (!ebooks.data) return <><AdminHeading title="Marketing centre" /><LoadState pending={ebooks.isPending} error={ebooks.error} /></>;
  if (!ebook) return <><AdminHeading title="Marketing centre" /><p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">Publish an ebook first, then come back to prepare promotions.</p></>;

  const price = inr(finalPrice(ebook.price_inr, ebook.discount_percent));
  const base = site.replace(/\/+$/, "");
  const link = `${base}/ebook/${ebook.slug}`;
  const tracked = (source: string, code?: string) => `${link}?utm_source=${source}${code ? `&utm_campaign=${encodeURIComponent(code)}` : ""}`;
  const t = ebook.title;

  const content: Record<Channel, { title: string; text: string }[]> = {
    instagram: [
      { title: "Reel caption", text: `Struggling with ${ebook.category.toLowerCase()} goals? 📘\n\n"${t}" gives you a clear, step-by-step plan.\n\n✅ Instant PDF after payment\n✅ Just ${price}\n✅ Pay with any UPI app\n\nLink in bio 👆\n\n#ebook #${slugify(ebook.category).replace(/-/g, "")} #india #learn #upi` },
      { title: "30-second Reel script", text: `HOOK (0–3s): "Stop scrolling if you want to get better at ${ebook.category.toLowerCase()}."\nPROBLEM (3–10s): Show the common struggle in one line on screen.\nSOLUTION (10–22s): Flip through 3 pages of "${t}" — name one tip from each.\nOFFER (22–27s): "It's only ${price}. PDF, instant download."\nCALL TO ACTION (27–30s): "Link in bio. Pay by UPI."` },
      { title: "Share link", text: tracked("instagram") },
    ],
    youtube: [
      { title: "Shorts title and description", text: `${t} — worth ${price}? (quick look)\n\nA 30-second look inside "${t}". Download the PDF here: ${tracked("youtube")}\n\n#shorts #ebook #${slugify(ebook.category).replace(/-/g, "")}` },
      { title: "45-second Shorts script", text: `0–5s: "Three things I wish I knew earlier about ${ebook.category.toLowerCase()}."\n5–30s: Share three short tips from the ebook, one per cut, with text on screen.\n30–40s: "All of this and more is in '${t}' — ${price}."\n40–45s: "Link in the description. Pay with any UPI app."` },
      { title: "Share link", text: tracked("youtube") },
    ],
    whatsapp: [
      { title: "WhatsApp message", text: `Hi! 👋\n\nI've put together an ebook: *${t}*.\n\nIt's a PDF you can read on your phone, for just *${price}*.\n\nTake a look here:\n${tracked("whatsapp")}\n\nPay with PhonePe, Google Pay or Paytm. Reply here if you have any questions.` },
      { title: "WhatsApp status text", text: `📘 New: ${t}\n${price} · PDF download\n${tracked("whatsapp")}` },
    ],
    ads: [
      { title: "Ad primary text", text: `Get "${t}" for ${price}.\n\nA practical PDF guide you can start using today. Pay with any UPI app and download after confirmation.` },
      { title: "Ad headline options", text: `${t} — ${price}\nA practical ${ebook.category.toLowerCase()} guide in PDF\nDownload today, pay by UPI` },
      { title: "Ad setup notes", text: `Objective: Traffic or Sales\nAudience: India, people interested in ${ebook.category.toLowerCase()}\nDestination link: create a tracking link below and paste it into the ad\nBudget: you set and approve this yourself in Meta Ads Manager — nothing here spends money.` },
    ],
  };

  const calendar = [
    `Day 1 — Instagram Reel: introduce "${t}" and the problem it solves.`,
    "Day 2 — WhatsApp status: share the cover, price and link.",
    "Day 3 — YouTube Short: three quick tips from the ebook.",
    "Day 4 — Instagram story: show a sample page and answer one common question.",
    "Day 5 — WhatsApp message to interested contacts (send it yourself, one by one).",
    "Day 6 — Reel or Short: who this ebook is for, and who it is not for.",
    `Day 7 — Reminder post: "${t}" for ${price}, link in bio. Review your numbers in Analytics.`,
  ];
  const waText = content.whatsapp[0]?.text ?? "";

  return (
    <>
      <AdminHeading title="Marketing centre" text="Prepare captions, scripts and tracking links, then post them yourself. Nothing is sent or posted automatically, and no money is spent from here." />
      <Panel className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="m-ebook">Ebook to promote</Label>
            <Select value={ebook.id} onValueChange={setEbookId}>
              <SelectTrigger id="m-ebook"><SelectValue /></SelectTrigger>
              <SelectContent>{ebooks.data.map((e) => <SelectItem key={e.id} value={e.id}>{e.title}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-site">Your website address</Label>
            <Input id="m-site" value={site} onChange={(e) => setSite(e.target.value)} placeholder="https://yourstore.com" />
            <p className="text-xs text-muted-foreground">Use your published address so links work for customers.</p>
          </div>
        </div>
      </Panel>

      <Tabs defaultValue="instagram">
        <TabsList className="h-auto flex-wrap justify-start">
          {CHANNELS.map((c) => <TabsTrigger key={c.key} value={c.key}>{c.label}</TabsTrigger>)}
        </TabsList>
        {CHANNELS.map((c) => (
          <TabsContent key={c.key} value={c.key} className="mt-4 grid gap-4 lg:grid-cols-2">
            {content[c.key].map((b) => <CopyBlock key={b.title} title={b.title} text={b.text} />)}
            {c.key === "whatsapp" && (
              <div className="rounded-xl border bg-background p-4">
                <p className="text-sm font-bold">Share on WhatsApp</p>
                <p className="mt-1 text-sm text-muted-foreground">Opens WhatsApp with the message filled in. You choose who to send it to and press send yourself.</p>
                <Button asChild className="mt-3 bg-success text-primary-foreground hover:bg-success/90">
                  <a href={`https://wa.me/?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer"><MessageCircle /> Open WhatsApp</a>
                </Button>
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Campaign tracking links">
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (campaignName.trim()) addCampaign.mutate();
            }}
          >
            <Input value={campaignName} onChange={(e) => setCampaignName(e.target.value)} placeholder="Campaign name, e.g. Diwali reel" aria-label="Campaign name" maxLength={80} className="sm:col-span-2" />
            <Select value={campaignChannel} onValueChange={(v) => setCampaignChannel(v as Channel)}>
              <SelectTrigger aria-label="Channel"><SelectValue /></SelectTrigger>
              <SelectContent>{CHANNELS.map((c) => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}</SelectContent>
            </Select>
            <Button type="submit" disabled={addCampaign.isPending || !campaignName.trim()}><Plus /> Create link</Button>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">Visits and orders from each link show up under Traffic sources and on the order. Enter what you spent on ads so profit is right.</p>
          <LoadState pending={campaigns.isPending} error={campaigns.error} />
          <ul className="mt-4 space-y-3">
            {campaigns.data?.length === 0 && <li className="text-sm text-muted-foreground">No campaigns yet.</li>}
            {campaigns.data?.map((c) => {
              const target = ebooks.data.find((e) => e.id === c.ebook_id);
              const url = `${base}/ebook/${target?.slug ?? ebook.slug}?utm_source=${c.channel}&utm_campaign=${encodeURIComponent(c.code)}`;
              return (
                <li key={c.id} className="rounded-xl border bg-background p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-bold">{c.name} <span className="font-normal capitalize text-muted-foreground">· {c.channel}</span></p>
                    <Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label={`Delete ${c.name}`} onClick={() => removeCampaign.mutate(c.id)}><Trash2 className="size-4" /></Button>
                  </div>
                  <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{url}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => void navigator.clipboard.writeText(url).then(() => toast.success("Link copied"))}><Copy /> Copy link</Button>
                    <form
                      className="flex items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const value = Math.max(0, Math.round(Number(new FormData(e.currentTarget).get("spend")) || 0));
                        setSpend.mutate({ id: c.id, spend: value });
                      }}
                    >
                      <Label htmlFor={`spend-${c.id}`} className="text-xs">Ad spend ₹</Label>
                      <Input id={`spend-${c.id}`} name="spend" type="number" min={0} defaultValue={c.ad_spend_inr} className="h-8 w-24" />
                      <Button size="sm" type="submit" variant="outline">Save</Button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Seven-day marketing calendar">
          <ol className="space-y-2 text-sm">
            {calendar.map((d) => <li key={d} className="rounded-lg bg-secondary/60 px-3 py-2">{d}</li>)}
          </ol>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => void navigator.clipboard.writeText(calendar.join("\n")).then(() => toast.success("Calendar copied"))}><Copy /> Copy calendar</Button>
          <p className="mt-3 text-xs text-muted-foreground">Prepared for {settings.storeName}. You post and send everything yourself.</p>
        </Panel>
      </div>
    </>
  );
}
