export const STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for payment",
  awaiting_verification: "Checking payment",
  paid: "Paid",
  rejected: "Payment not matched",
  refunded: "Refunded",
  failed: "Failed",
};

export function orderCode(id: string): string {
  return id.slice(0, 8).toUpperCase();
}
