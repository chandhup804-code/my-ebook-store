import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type Client = SupabaseClient<Database>;

export interface AccountOrder {
  id: string;
  status: string;
  totalInr: number;
  createdAt: string;
  paidAt: string | null;
  paymentReference: string | null;
  items: { ebookId: string | null; title: string; priceInr: number }[];
}

export interface AccountData {
  isAdmin: boolean;
  orders: AccountOrder[];
  ownedEbookIds: string[];
}

export async function loadAccount(supabase: Client, userId: string): Promise<AccountData> {
  const [roleRes, ordersRes] = await Promise.all([
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase
      .from("orders")
      .select("id,status,total_inr,created_at,paid_at,payment_reference,order_items(ebook_id,title,price_inr)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  if (ordersRes.error) throw new Error("Could not load your orders");
  const orders = ordersRes.data.map((o) => ({
    id: o.id,
    status: o.status,
    totalInr: o.total_inr,
    createdAt: o.created_at,
    paidAt: o.paid_at,
    paymentReference: o.payment_reference,
    items: o.order_items.map((i) => ({ ebookId: i.ebook_id, title: i.title, priceInr: i.price_inr })),
  }));
  const owned = new Set<string>();
  for (const o of orders) {
    if (o.status !== "paid") continue;
    for (const i of o.items) if (i.ebookId) owned.add(i.ebookId);
  }
  return { isAdmin: roleRes.data === true, orders, ownedEbookIds: [...owned] };
}

export type OrderResult = { ok: true; orderId: string } | { ok: false; error: string };

/** Creates a pending order with prices read from the database, never from the browser. */
export async function createPendingOrder(
  supabase: Client,
  userId: string,
  email: string | null,
  ebookIds: string[],
  campaign: string | null,
): Promise<OrderResult> {
  const account = await loadAccount(supabase, userId);
  const wanted = [...new Set(ebookIds)].filter((id) => !account.ownedEbookIds.includes(id));
  if (wanted.length === 0) return { ok: false, error: "You already own these ebooks." };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: settings } = await supabaseAdmin.from("store_settings").select("upi_id").maybeSingle();
  if (!settings?.upi_id) return { ok: false, error: "Payments are not set up yet." };

  const { data: ebooks, error } = await supabaseAdmin
    .from("ebooks").select("id,title,price_inr,discount_percent,pdf_path").eq("status", "published").in("id", wanted);
  if (error || !ebooks || ebooks.length !== wanted.length) {
    return { ok: false, error: "Some ebooks in your cart are no longer available." };
  }
  const missingFile = ebooks.find((e) => !e.pdf_path);
  if (missingFile) return { ok: false, error: `"${missingFile.title}" is not ready for sale yet.` };

  const items = ebooks.map((e) => ({
    ebook_id: e.id,
    title: e.title,
    price_inr: Math.round(e.price_inr * (1 - e.discount_percent / 100)),
  }));
  const total = items.reduce((sum, i) => sum + i.price_inr, 0);
  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .insert({ user_id: userId, email, total_inr: total, status: "pending", campaign_code: campaign })
    .select("id")
    .single();
  if (orderError || !order) return { ok: false, error: "Could not create your order. Please try again." };
  const { error: itemsError } = await supabaseAdmin
    .from("order_items").insert(items.map((i) => ({ ...i, order_id: order.id })));
  if (itemsError) {
    await supabaseAdmin.from("orders").delete().eq("id", order.id);
    return { ok: false, error: "Could not create your order. Please try again." };
  }
  return { ok: true, orderId: order.id };
}

export async function saveReference(
  userId: string,
  orderId: string,
  reference: string,
): Promise<{ ok: boolean; error?: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({ payment_reference: reference, status: "awaiting_verification" })
    .eq("id", orderId)
    .eq("user_id", userId)
    .in("status", ["pending", "rejected"])
    .select("id");
  if (error) {
    if (error.code === "23505") return { ok: false, error: "This transaction number was already used for another order." };
    return { ok: false, error: "Could not save the transaction number. Please try again." };
  }
  if (!data || data.length === 0) return { ok: false, error: "This order can no longer be changed." };
  return { ok: true };
}

/** A 5-minute link to the full PDF, only for a buyer whose payment was confirmed. */
export async function signedDownload(
  supabase: Client,
  userId: string,
  ebookId: string,
): Promise<{ url: string } | { error: string }> {
  const account = await loadAccount(supabase, userId);
  if (!account.ownedEbookIds.includes(ebookId)) return { error: "You have not bought this ebook." };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: ebook } = await supabaseAdmin.from("ebooks").select("pdf_path,slug").eq("id", ebookId).maybeSingle();
  if (!ebook?.pdf_path) return { error: "The file for this ebook is not available yet. Please contact support." };
  const { data, error } = await supabaseAdmin.storage
    .from("ebook-files")
    .createSignedUrl(ebook.pdf_path, 300, { download: `${ebook.slug}.pdf` });
  if (error || !data) return { error: "Could not prepare your download. Please try again." };
  return { url: data.signedUrl };
}
