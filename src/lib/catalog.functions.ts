import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchCatalog, fetchEbook, fetchSettings, recordEvent, saveSupportMessage } from "./catalog.server";

export const getSettings = createServerFn({ method: "GET" }).handler(async () => fetchSettings());

export const getCatalog = createServerFn({ method: "GET" }).handler(async () => fetchCatalog());

export const getEbook = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }) => {
    if (!/^[a-z0-9-]{1,100}$/.test(data.slug)) return null;
    return fetchEbook(data.slug);
  });

const uuid = z.string().regex(/^[0-9a-f-]{36}$/i);

export const trackEvent = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        type: z.enum(["visit", "product_view"]),
        ebookId: uuid.nullable(),
        source: z.string().trim().min(1).max(60),
        campaign: z.string().trim().max(60).nullable(),
        sessionId: z.string().regex(/^[a-zA-Z0-9-]{8,64}$/),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await recordEvent(data);
    return { ok: true };
  });

export const sendSupportMessage = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        name: z.string().trim().min(1).max(100),
        email: z.string().trim().email().max(255),
        message: z.string().trim().min(1).max(3000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => ({ ok: await saveSupportMessage(data) }));
