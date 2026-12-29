const VISITOR_KEY = "ebook-store-visitor";
const SOURCE_KEY = "ebook-store-source";
const CAMPAIGN_KEY = "ebook-store-campaign";

function randomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A random id kept in this browser so one visitor is counted once. Holds no personal details. */
export function visitorId(): string {
  let id = window.localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = randomId();
    window.localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

/** Where this visit came from, worked out once per browser tab session. */
export function visitOrigin(): { source: string; campaign: string | null; isNew: boolean } {
  const saved = window.sessionStorage.getItem(SOURCE_KEY);
  if (saved) return { source: saved, campaign: window.sessionStorage.getItem(CAMPAIGN_KEY), isNew: false };
  const params = new URLSearchParams(window.location.search);
  let source = (params.get("utm_source") ?? "").trim().toLowerCase();
  if (!source && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname.replace(/^www\./, "");
      if (host && host !== window.location.hostname) source = host;
    } catch {
      // Ignore a referrer that is not a URL.
    }
  }
  source = (source || "direct").slice(0, 60);
  const campaign = (params.get("utm_campaign") ?? "").trim().slice(0, 60) || null;
  window.sessionStorage.setItem(SOURCE_KEY, source);
  if (campaign) window.sessionStorage.setItem(CAMPAIGN_KEY, campaign);
  return { source, campaign, isNew: true };
}
