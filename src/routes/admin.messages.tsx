import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AdminHeading, LoadState } from "@/components/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { must } from "@/lib/admin";

export const Route = createFileRoute("/admin/messages")({ component: Messages });

function Messages() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["admin", "messages"],
    queryFn: async () => must(await supabase.from("support_messages").select("*").order("created_at", { ascending: false }).limit(200)),
  });
  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("support_messages").update({ status }).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "messages"] }),
    onError: (e) => toast.error(e.message),
  });
  return (
    <>
      <AdminHeading title="Support messages" text="Messages sent from the Support page, newest first. Reply from your own email or WhatsApp." />
      <LoadState pending={list.isPending} error={list.error} />
      {list.data?.length === 0 && <p className="rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">No messages yet.</p>}
      <ul className="space-y-3">
        {list.data?.map((m) => (
          <li key={m.id} className="rounded-2xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{m.name} · <a className="text-primary underline" href={`mailto:${m.email}`}>{m.email}</a></p>
              <Badge variant={m.status === "open" ? "default" : "secondary"}>{m.status === "open" ? "Open" : "Resolved"}</Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</p>
            <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => setStatus.mutate({ id: m.id, status: m.status === "open" ? "resolved" : "open" })}>
              {m.status === "open" ? "Mark resolved" : "Reopen"}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}
