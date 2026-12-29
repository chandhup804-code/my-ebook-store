import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminHeading, LoadState } from "@/components/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { must, uploadStoreFile, type ProjectRow } from "@/lib/admin";
import { slugify } from "@/lib/format";

export const Route = createFileRoute("/admin/workspace")({ component: Workspace });

const STAGES = [
  { key: "idea", label: "1. Topic idea", help: "What is the ebook about, and who is it for?" },
  { key: "outline", label: "2. Chapter outline", help: "List the chapters, one per line." },
  { key: "draft", label: "3. Draft writing", help: "Write or paste your draft." },
  { key: "review", label: "4. Editing and review", help: "Note what to fix before it goes on sale." },
  { key: "cover", label: "5. Cover upload", help: "Upload the cover image." },
  { key: "approved", label: "6. Final approval", help: "Approved and ready to publish." },
] as const;

const stageIndex = (key: string) => Math.max(0, STAGES.findIndex((s) => s.key === key));

function Workspace() {
  const qc = useQueryClient();
  const [open, setOpen] = useState<ProjectRow | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const list = useQuery({
    queryKey: ["admin", "projects"],
    queryFn: async () => must(await supabase.from("ebook_projects").select("*").order("updated_at", { ascending: false }).limit(200)),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "projects"] });

  const create = useMutation({
    mutationFn: async (): Promise<ProjectRow> => {
      const { data, error } = await supabase.from("ebook_projects").insert({ title: newTitle.trim() }).select("*").maybeSingle();
      if (error || !data) throw new Error(error?.message ?? "Could not start the ebook");
      return data;
    },
    onSuccess: async (row) => {
      setNewTitle("");
      setOpen(row);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const save = useMutation({
    mutationFn: async (p: ProjectRow) => {
      const { error } = await supabase.from("ebook_projects").update({
        title: p.title, topic: p.topic, audience: p.audience, outline: p.outline, draft: p.draft, review_notes: p.review_notes,
        cover_url: p.cover_url, stage: p.stage, approved_at: p.approved_at, updated_at: new Date().toISOString(),
      }).eq("id", p.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Saved");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ebook_projects").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      setOpen(null);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const publish = useMutation({
    mutationFn: async (p: ProjectRow) => {
      const { error } = await supabase.from("ebooks").insert({
        title: p.title, slug: `${slugify(p.title)}-${crypto.randomUUID().slice(0, 4)}`, description: p.topic,
        price_inr: 99, cover_url: p.cover_url, status: "draft",
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => toast.success("Draft listing created. Open Ebooks to upload the PDF, set the price and publish."),
    onError: (e) => toast.error(e.message),
  });

  const set = <K extends keyof ProjectRow>(key: K, value: ProjectRow[K]) => setOpen((p) => (p ? { ...p, [key]: value } : p));
  const idx = open ? stageIndex(open.stage) : 0;

  return (
    <>
      <AdminHeading title="Ebook workspace" text="Take each new ebook from idea to final approval. Nothing here is visible to customers." />
      <form
        className="mb-6 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (newTitle.trim()) create.mutate();
        }}
      >
        <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Working title for a new ebook" aria-label="Working title" className="max-w-sm bg-card" maxLength={150} />
        <Button type="submit" disabled={create.isPending || !newTitle.trim()}><Plus /> Start ebook</Button>
      </form>
      <LoadState pending={list.isPending} error={list.error} />
      {list.data?.length === 0 && <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">No ebooks in progress. Start one with a working title.</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {list.data?.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => setOpen(p)} className="w-full rounded-2xl border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 truncate font-display font-bold">{p.title}</p>
                <Badge variant={p.stage === "approved" ? "default" : "secondary"}>{STAGES[stageIndex(p.stage)]?.label}</Badge>
              </div>
              <div className="mt-3 flex gap-1" aria-hidden>
                {STAGES.map((s, i) => <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= stageIndex(p.stage) ? "bg-primary" : "bg-secondary"}`} />)}
              </div>
              <p className="mt-2 truncate text-sm text-muted-foreground">{p.audience || "No target audience yet"}</p>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{open?.title}</DialogTitle>
            <DialogDescription>{STAGES[idx]?.label} — {STAGES[idx]?.help}</DialogDescription>
          </DialogHeader>
          {open && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {STAGES.slice(0, 5).map((s) => (
                  <Button key={s.key} size="sm" variant={open.stage === s.key ? "default" : "outline"} onClick={() => setOpen({ ...open, stage: s.key, approved_at: null })}>{s.label}</Button>
                ))}
              </div>
              <div className="space-y-1.5"><Label htmlFor="p-title">Title</Label><Input id="p-title" value={open.title} onChange={(e) => set("title", e.target.value)} maxLength={150} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="p-topic">Topic idea</Label><Textarea id="p-topic" rows={3} value={open.topic} onChange={(e) => set("topic", e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="p-aud">Target audience</Label><Textarea id="p-aud" rows={3} value={open.audience} onChange={(e) => set("audience", e.target.value)} /></div>
              </div>
              <div className="space-y-1.5"><Label htmlFor="p-outline">Chapter outline</Label><Textarea id="p-outline" rows={5} value={open.outline} onChange={(e) => set("outline", e.target.value)} placeholder={"Chapter 1 — …\nChapter 2 — …"} /></div>
              <div className="space-y-1.5">
                <Label htmlFor="p-draft">Draft</Label>
                <Textarea id="p-draft" rows={10} value={open.draft} onChange={(e) => set("draft", e.target.value)} />
                <p className="text-xs text-muted-foreground">{open.draft.trim() ? open.draft.trim().split(/\s+/).length : 0} words</p>
              </div>
              <div className="space-y-1.5"><Label htmlFor="p-review">Editing and review notes</Label><Textarea id="p-review" rows={3} value={open.review_notes} onChange={(e) => set("review_notes", e.target.value)} /></div>
              <div className="space-y-1.5">
                <Label htmlFor="p-cover">Cover image</Label>
                <Input
                  id="p-cover" type="file" accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      set("cover_url", await uploadStoreFile("ebook-public", file));
                      toast.success("Cover uploaded — remember to save");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Upload failed");
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">{open.cover_url ? "A cover is attached." : "No cover yet."}</p>
              </div>
              {open.stage === "approved" ? (
                <div className="rounded-xl border border-success/40 bg-success/10 p-4">
                  <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5 text-success" /> Approved for publishing</p>
                  <p className="mt-1 text-sm text-muted-foreground">Create a draft store listing, then upload the final PDF and set the price in <Link to="/admin/ebooks" className="font-semibold text-primary underline">Ebooks</Link>.</p>
                  <Button size="sm" className="mt-3" disabled={publish.isPending} onClick={() => publish.mutate(open)}>Create draft store listing</Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  disabled={!open.outline.trim() || !open.draft.trim() || !open.cover_url}
                  onClick={() => {
                    const approved = { ...open, stage: "approved", approved_at: new Date().toISOString() };
                    setOpen(approved);
                    save.mutate(approved);
                  }}
                >
                  <CheckCircle2 /> Give final approval
                </Button>
              )}
              {open.stage !== "approved" && (!open.outline.trim() || !open.draft.trim() || !open.cover_url) && (
                <p className="text-xs text-muted-foreground">Final approval needs an outline, a draft and a cover.</p>
              )}
              <div className="flex flex-wrap justify-between gap-2 border-t pt-4">
                <Button variant="ghost" className="text-destructive" onClick={() => remove.mutate(open.id)} disabled={remove.isPending}><Trash2 /> Delete project</Button>
                <Button onClick={() => save.mutate(open)} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save changes"}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
