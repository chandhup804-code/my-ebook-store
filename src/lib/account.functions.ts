import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createPendingOrder, loadAccount, saveReference, signedDownload } from "./account.server";

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadAccount(context.supabase, context.userId));

export const createOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ ebookIds: z.array(uuid).min(1).max(30), campaign: z.string().trim().max(60).nullable() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : null;
    return createPendingOrder(context.supabase, context.userId, email, data.ebookIds, data.campaign);
  });

export const submitPaymentReference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        orderId: uuid,
        reference: z.string().trim().regex(/^[A-Za-z0-9]{8,35}$/, "Enter the UPI transaction number from your payment app."),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => saveReference(context.userId, data.orderId, data.reference.toUpperCase()));

export const getDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ebookId: uuid }).parse(d))
  .handler(async ({ data, context }) => signedDownload(context.supabase, context.userId, data.ebookId));

export const addReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        ebookId: uuid,
        displayName: z.string().trim().min(1).max(60),
        rating: z.number().int().min(1).max(5),
        body: z.string().trim().min(1).max(1500),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    // Row rules allow this only for someone with a confirmed purchase of the ebook.
    const { error } = await context.supabase.from("reviews").insert({
      ebook_id: data.ebookId,
      user_id: context.userId,
      display_name: data.displayName,
      rating: data.rating,
      body: data.body,
    });
    if (!error) return { ok: true as const };
    if (error.code === "23505") return { ok: false as const, error: "You have already reviewed this ebook." };
    return { ok: false as const, error: "Only buyers of this ebook can review it." };
  });
