export function inr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** Price after discount, in whole rupees. */
export function finalPrice(priceInr: number, discountPercent: number): number {
  const pct = Math.min(90, Math.max(0, discountPercent));
  return Math.round(priceInr * (1 - pct / 100));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
