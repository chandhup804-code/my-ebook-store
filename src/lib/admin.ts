import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Tables = Database["public"]["Tables"];
export type EbookRow = Tables["ebooks"]["Row"];
export type OrderRow = Tables["orders"]["Row"];
export type ProjectRow = Tables["ebook_projects"]["Row"];
export type CampaignRow = Tables["campaigns"]["Row"];

export const isDirectUrl = (v: string) => v.startsWith("/") || v.startsWith("http");

/** Uploads a cover or sample (readable by everyone) or a full PDF (private) and returns its stored path. */
export async function uploadStoreFile(bucket: "ebook-public" | "ebook-files", file: File): Promise<string> {
  const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);
  const path = `${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

/** Links for showing stored covers in the admin area. */
export async function coverLinks(values: (string | null)[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const paths: string[] = [];
  for (const v of values) {
    if (!v) continue;
    if (isDirectUrl(v)) out[v] = v;
    else paths.push(v);
  }
  if (paths.length > 0) {
    const { data } = await supabase.storage.from("ebook-public").createSignedUrls([...new Set(paths)], 3600);
    for (const item of data ?? []) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  }
  return out;
}

export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new Error("No data returned");
  return res.data;
}

export function downloadCsv(filename: string, rows: (string | number | null)[][]): void {
  const esc = (v: string | number | null) => {
    const s = v === null ? "" : String(v);
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
