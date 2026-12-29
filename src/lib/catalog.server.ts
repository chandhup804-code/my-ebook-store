import type { Database } from "@/integrations/supabase/types";

type EbookRow = Database["public"]["Tables"]["ebooks"]["Row"];

export interface PublicEbook {
  id: string;
  slug: string;
  title: string;
  author: string;
  description: string;
  category: string;
  priceInr: number;
  discountPercent: number;
  finalPriceInr: number;
  coverUrl: string | null;
  sampleUrl: string | null;
  isDemo: boolean;
  isFeatured: boolean;
  salesCount: number;
  hasFile: boolean;
}

export interface PublicReview {
  id: string;
  ebookId: string;
  ebookTitle: string;
  displayName: string;
  rating: number;
  body: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  supportEmail: string;
  upiId: string;
  upiPayeeName: string;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "My Ebook Store",
  tagline: "Practical ebooks for students, job seekers and small businesses in India.",
  whatsappNumber: "",
  supportEmail: "",
  upiId: "",
  upiPayeeName: "",
};

const isDirectUrl = (v: string) => v.startsWith("/") || v.startsWith("http");

async function publicClient() {
  const { supabasePublic } = await import("@/integrations/supabase/client.server");
  return supabasePublic;
}

/** Turns stored cover and sample paths into links the browser can open (valid for a day). */
async function signPaths(paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const toSign = [...new Set(paths.filter((p) => !isDirectUrl(p)))];
  if (toSign.length === 0) return out;
  const supabase = await publicClient();
  const { data, error } = await supabase.storage.from("ebook-public").createSignedUrls(toSign, 86400);
  if (error) {
    console.error("Could not sign store files", error);
    return out;
  }
  for (const item of data) {
    if (item.path && item.signedUrl) out.set(item.path, item.signedUrl);
  }
  return out;
}

async function toPublic(rows: EbookRow[]): Promise<PublicEbook[]> {
  const paths = rows.flatMap((r) => [r.cover_url, r.sample_path]).filter((p): p is string => !!p);
  const signed = await signPaths(paths);
  const resolve = (p: string | null) => (p ? (isDirectUrl(p) ? p : (signed.get(p) ?? null)) : null);
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    author: r.author,
    description: r.description,
    category: r.category,
    priceInr: r.price_inr,
    discountPercent: r.discount_percent,
    finalPriceInr: Math.round(r.price_inr * (1 - r.discount_percent / 100)),
    coverUrl: resolve(r.cover_url),
    sampleUrl: resolve(r.sample_path),
    isDemo: r.is_demo,
    isFeatured: r.is_featured,
    salesCount: r.sales_count,
    hasFile: !!r.pdf_path,
  }));
}

export async function fetchSettings(): Promise<StoreSettings> {
  try {
    const supabase = await publicClient();
    const { data, error } = await supabase.from("store_settings").select("*").maybeSingle();
    if (error || !data) return DEFAULT_SETTINGS;
    return {
      storeName: data.store_name,
      tagline: data.tagline,
      whatsappNumber: data.whatsapp_number,
      supportEmail: data.support_email,
      upiId: data.upi_id,
      upiPayeeName: data.upi_payee_name,
    };
  } catch (error) {
    console.error("Could not load store settings", error);
    return DEFAULT_SETTINGS;
  }
}

export async function fetchCatalog(): Promise<{ ebooks: PublicEbook[]; reviews: PublicReview[] }> {
  const supabase = await publicClient();
  const [ebooksRes, reviewsRes] = await Promise.all([
    supabase.from("ebooks").select("*").eq("status", "published").order("created_at", { ascending: false }).limit(500),
    supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(6),
  ]);
  if (ebooksRes.error) throw new Error("Could not load the ebooks");
  const ebooks = await toPublic(ebooksRes.data);
  const titles = new Map(ebooks.map((e) => [e.id, e.title]));
  const reviews = (reviewsRes.data ?? [])
    .filter((r) => titles.has(r.ebook_id))
    .map((r) => ({
      id: r.id,
      ebookId: r.ebook_id,
      ebookTitle: titles.get(r.ebook_id) ?? "",
      displayName: r.display_name,
      rating: r.rating,
      body: r.body,
      createdAt: r.created_at,
    }));
  return { ebooks, reviews };
}

export async function fetchEbook(slug: string): Promise<{ ebook: PublicEbook; reviews: PublicReview[] } | null> {
  const supabase = await publicClient();
  const { data, error } = await supabase.from("ebooks").select("*").eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) throw new Error("Could not load this ebook");
  if (!data) return null;
  const [ebook] = await toPublic([data]);
  if (!ebook) return null;
  const { data: reviewRows } = await supabase
    .from("reviews").select("*").eq("ebook_id", data.id).order("created_at", { ascending: false }).limit(50);
  const reviews = (reviewRows ?? []).map((r) => ({
    id: r.id,
    ebookId: r.ebook_id,
    ebookTitle: ebook.title,
    displayName: r.display_name,
    rating: r.rating,
    body: r.body,
    createdAt: r.created_at,
  }));
  return { ebook, reviews };
}

export async function recordEvent(input: {
  type: "visit" | "product_view";
  ebookId: string | null;
  source: string;
  campaign: string | null;
  sessionId: string;
}): Promise<void> {
  const supabase = await publicClient();
  const { error } = await supabase.from("page_events").insert({
    event_type: input.type,
    ebook_id: input.ebookId,
    source: input.source,
    campaign_code: input.campaign,
    session_id: input.sessionId,
  });
  if (error) console.error("Could not record visit", error.message);
}

export async function saveSupportMessage(input: { name: string; email: string; message: string }): Promise<boolean> {
  const supabase = await publicClient();
  const { error } = await supabase.from("support_messages").insert(input);
  if (error) console.error("Could not save support message", error.message);
  return !error;
}
