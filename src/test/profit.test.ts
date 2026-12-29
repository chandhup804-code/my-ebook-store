import { describe, expect, it } from "vitest";
import { calculateProfit } from "@/lib/profit";
import { finalPrice } from "@/lib/format";

describe("profit calculator", () => {
  it("net profit = revenue - fees - refunds - advertising - other expenses - taxes", () => {
    const r = calculateProfit({
      price: 299, sales: 100, feePercent: 2, feeFixed: 0, taxPercent: 18,
      advertising: 5000, refunds: 598, otherExpenses: 1000,
    });
    expect(r.revenue).toBe(29900);
    expect(r.fees).toBeCloseTo(598);
    expect(r.taxes).toBeCloseTo(5382);
    expect(r.netProfit).toBeCloseTo(29900 - 598 - 598 - 5000 - 1000 - 5382);
    expect(r.totalExpenses).toBeCloseTo(598 + 598 + 5000 + 1000 + 5382);
    expect(r.profitPerSale).toBeCloseTo(r.netProfit / 100);
    expect(r.adCostPerPurchase).toBe(50);
  });

  it("break-even sales cover advertising, refunds and other expenses", () => {
    const r = calculateProfit({
      price: 100, sales: 10, feePercent: 0, feeFixed: 0, taxPercent: 0,
      advertising: 950, refunds: 0, otherExpenses: 0,
    });
    expect(r.breakEvenSales).toBe(10);
  });

  it("handles zero sales without dividing by zero", () => {
    const r = calculateProfit({
      price: 99, sales: 0, feePercent: 2, feeFixed: 0, taxPercent: 0,
      advertising: 500, refunds: 0, otherExpenses: 0,
    });
    expect(r.profitPerSale).toBe(0);
    expect(r.adCostPerPurchase).toBe(0);
    expect(r.netProfit).toBe(-500);
  });
});

describe("discounts", () => {
  it("applies a percentage discount in whole rupees", () => {
    expect(finalPrice(499, 20)).toBe(399);
    expect(finalPrice(299, 0)).toBe(299);
  });
});
