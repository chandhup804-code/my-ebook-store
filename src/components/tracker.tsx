import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { trackEvent } from "@/lib/catalog.functions";
import { visitOrigin, visitorId } from "@/lib/tracking";

/** Counts one visit per browser session, with where it came from. */
export function VisitTracker() {
  const track = useServerFn(trackEvent);
  useEffect(() => {
    const origin = visitOrigin();
    if (!origin.isNew || window.location.pathname.startsWith("/admin")) return;
    void track({ data: { type: "visit", ebookId: null, source: origin.source, campaign: origin.campaign, sessionId: visitorId() } }).catch(() => undefined);
  }, [track]);
  return null;
}

export function ProductViewTracker({ ebookId }: { ebookId: string }) {
  const track = useServerFn(trackEvent);
  useEffect(() => {
    const origin = visitOrigin();
    void track({ data: { type: "product_view", ebookId, source: origin.source, campaign: origin.campaign, sessionId: visitorId() } }).catch(() => undefined);
  }, [track, ebookId]);
  return null;
}
