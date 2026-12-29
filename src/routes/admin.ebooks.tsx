import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminHeading, LoadState } from "@/components/admin-ui";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { coverLinks, must, uploadStoreFile, type EbookRow } from "@/lib/admin";
import { finalPrice, inr, slugify } from "@/lib/format";

export const Route = createFileRoute("/admin/ebooks")({ component: AdminEbooks });

interface Draft {
  id: string | null;
  title: string;
  slug: string;
  author: string;
  category: string;
  description: string;
  price: string;
  discount: string;
  isFeatured: boolean;
  isDemo: boolean;
  published: boolean;
  coverUrl: string | null;
  pdfPath: string | null;
  samplePath: string | null;
}

const EMPTY: Draft = {
  id: null, title: "", slug: "", author: "", category: "General", description: "", price: "99", discount: "0",
  isFeatured: false, isDemo: false, published: false, coverUrl: null, pdfPath: null, samplePath: null,
};

const toDraft = (e: EbookRow): Draft => ({
  id: e.id, title: e.title, slug: e.slug, author: e.author, category: e.category, description: e.description,
  price: String(e.price_inr), discount: String(e.discount_percent), isFeatured: e.is_featured, isDemo: e.is_demo,
  published: e.status === "published", coverUrl: e.cover_url, pdfPath: e.pdf_path, samplePath: e.sample_path,
});

function FileField({ id, label, accept, current, bucket, onUploaded, hint }: {
  id: string; label: string; accept: string; current: string | null; bucket: "ebook-public" | "ebook-files";
  onUploaded: (path: string | null) => void; hint: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id} type="file" accept={accept} disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          try {
            onUploaded(await uploadStoreFile(bucket, file));
            toast.success(`${label} uploaded`);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Upload failed");
          } finally {
            setBusy(false);
          }
        }}
      />
      <p className="text-xs text-muted-foreground">
        {busy ? "Uploading…" : current ? "A file is attached. Choose a new one to replace it." : hint}
        {current && !busy && <button type="button" className="ml-2 font-semibold text-destructive underline" onClick={() => onUploaded(null)}>Remove</button>}
      </p>
    </div>
  );
}

function AdminEbooks() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const list = useQuery({
    queryKey: ["admin", "ebooks"],
    queryFn: async () => {
      const rows = must(await supabase.from("ebooks").select("*").order("created_at", { ascending: false }).limit(500));
      return { rows, covers: await coverLinks(rows.map((r) => r.cover_url)) };
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "ebooks"] });

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const price = Math.round(Number(d.price));
      const discount = Math.round(Number(d.discount));
      if (!d.title.trim()) throw new Error("Add a title.");
      if (!Number.isFinite(price) || price < 0) throw new Error("Enter a valid price in rupees.");
      if (!Number.isFinite(discount) || discount < 0 || discount > 90) throw new Error("Discount must be between 0 and 90%.");
      if (d.published && !d.pdfPath) throw new Error("Upload the ebook PDF before publishing.");
      const values = {
        title: d.title.trim(), slug: slugify(d.slug || d.title) || crypto.randomUUID().slice(0, 8), author: d.author.trim(),
        category: d.category.trim() || "General", description: d.description.trim(), price_inr: price, discount_percent: discount,
        is_featured: d.isFeatured, is_demo: d.isDemo, status: d.published ? "published" : "draft",
        cover_url: d.coverUrl, pdf_path: d.pdfPath, sample_path: d.samplePath, updated_at: new Date().toISOString(),
      };
      const res = d.id ? await supabase.from("ebooks").update(values).eq("id", d.id) : await supabase.from("ebooks").insert(values);
      if (res.error) throw new Error(res.error.code === "23505" ? "Another ebook already uses this web address (slug)." : res.error.message);
    },
    onSuccess: async () => {
      toast.success("Ebook saved");
      setDraft(null);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ebooks").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Ebook deleted");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  return (
    <>
      <AdminHeading
        title="Ebooks"
        text="Add your own ebooks, upload covers and PDFs, set prices and discounts. Delete the demo listings once your own are ready."
        action={<Button onClick={() => setDraft(EMPTY)}><Plus /> Add ebook</Button>}
      />
      <LoadState pending={list.isPending} error={list.error} />
      {list.data && list.data.rows.length === 0 && <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">No ebooks yet. Add your first one.</p>}
      <ul className="space-y-3">
        {list.data?.rows.map((e) => {
          const cover = e.cover_url ? list.data.covers[e.cover_url] : undefined;
          return (
            <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <div className="h-20 w-14 overflow-hidden rounded-md bg-navy">
                {cover && <img src={cover} alt="" className="size-full object-cover" loading="lazy" />}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display font-bold">{e.title}</p>
                <p className="text-sm text-muted-foreground">
                  {e.category} · {inr(finalPrice(e.price_inr, e.discount_percent))}
                  {e.discount_percent > 0 && <> (was {inr(e.price_inr)}, {e.discount_percent}% off)</>} · {e.sales_count} sold
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge variant={e.status === "published" ? "default" : "secondary"}>{e.status === "published" ? "Published" : "Draft"}</Badge>
                  {e.is_demo && <Badge className="bg-warning text-foreground hover:bg-warning">Demo</Badge>}
                  {e.is_featured && <Badge variant="outline">Featured</Badge>}
                  <Badge variant="outline">{e.pdf_path ? "PDF uploaded" : "No PDF — cannot be sold"}</Badge>
                  {e.sample_path && <Badge variant="outline">Free sample</Badge>}
                </div>
              </div>
              <div className="col-span-2 flex gap-2 sm:col-span-1">
                <Button variant="outline" size="sm" onClick={() => setDraft(toDraft(e))}><Pencil /> Edit</Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button variant="outline" size="sm"><Trash2 /> Delete</Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete “{e.title}”?</AlertDialogTitle>
                      <AlertDialogDescription>It disappears from the store. Past orders keep its title, but buyers can no longer download it.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove.mutate(e.id)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit ebook" : "Add ebook"}</DialogTitle>
            <DialogDescription>Prices are in ₹ INR. The full PDF is stored privately and only buyers can download it.</DialogDescription>
          </DialogHeader>
          {draft && (
            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(draft);
              }}
            >
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="e-title">Title</Label><Input id="e-title" value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={150} required /></div>
              <div className="space-y-2"><Label htmlFor="e-author">Author name</Label><Input id="e-author" value={draft.author} onChange={(e) => set("author", e.target.value)} maxLength={100} /></div>
              <div className="space-y-2"><Label htmlFor="e-cat">Category</Label><Input id="e-cat" value={draft.category} onChange={(e) => set("category", e.target.value)} maxLength={60} /></div>
              <div className="space-y-2"><Label htmlFor="e-price">Price (₹)</Label><Input id="e-price" type="number" min={0} step={1} value={draft.price} onChange={(e) => set("price", e.target.value)} required /></div>
              <div className="space-y-2"><Label htmlFor="e-disc">Discount (%)</Label><Input id="e-disc" type="number" min={0} max={90} step={1} value={draft.discount} onChange={(e) => set("discount", e.target.value)} /></div>
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="e-desc">Description</Label><Textarea id="e-desc" rows={4} value={draft.description} onChange={(e) => set("description", e.target.value)} maxLength={5000} /></div>
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="e-slug">Web address (optional)</Label><Input id="e-slug" value={draft.slug} onChange={(e) => set("slug", e.target.value)} placeholder="made from the title when left empty" maxLength={80} /></div>
              <FileField id="e-cover" label="Cover image" accept="image/*" current={draft.coverUrl} bucket="ebook-public" onUploaded={(p) => set("coverUrl", p)} hint="Portrait image, up to 5 MB works best." />
              <FileField id="e-pdf" label="Ebook PDF (private)" accept="application/pdf" current={draft.pdfPath} bucket="ebook-files" onUploaded={(p) => set("pdfPath", p)} hint="Up to 50 MB. Needed before publishing." />
              <FileField id="e-sample" label="Free sample PDF" accept="application/pdf" current={draft.samplePath} bucket="ebook-public" onUploaded={(p) => set("samplePath", p)} hint="Optional. Anyone can read it." />
              <div className="space-y-3 rounded-xl border p-3">
                <label className="flex items-center justify-between gap-3 text-sm font-semibold">Published in the store <Switch checked={draft.published} onCheckedChange={(v) => set("published", v)} /></label>
                <label className="flex items-center justify-between gap-3 text-sm font-semibold">Featured on the home page <Switch checked={draft.isFeatured} onCheckedChange={(v) => set("isFeatured", v)} /></label>
                <label className="flex items-center justify-between gap-3 text-sm font-semibold">Label as demo listing <Switch checked={draft.isDemo} onCheckedChange={(v) => set("isDemo", v)} /></label>
              </div>
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
                <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save ebook"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
