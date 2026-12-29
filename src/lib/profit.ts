export interface ProfitInput {
  price: number;
  sales: number;
  /** Payment processing fee as a percentage of each sale. */
  feePercent: number;
  /** Fixed payment fee per sale, in rupees. */
  feeFixed: number;
  /** Applicable taxes as a percentage of revenue. */
  taxPercent: number;
  advertising: number;
  refunds: number;
  otherExpenses: number;
}

export interface ProfitResult {
  revenue: number;
  fees: number;
  taxes: number;
  totalExpenses: number;
  netProfit: number;
  profitPerSale: number;
  /** Sales needed to cover advertising, refunds and other expenses; null when a sale earns nothing. */
  breakEvenSales: number | null;
  adCostPerPurchase: number;
}

const n = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

/** Net profit = Revenue − fees − refunds − advertising − other expenses − applicable taxes. */
export function calculateProfit(input: ProfitInput): ProfitResult {
  const price = n(input.price);
  const sales = Math.floor(n(input.sales));
  const revenue = price * sales;
  const feePerSale = (price * n(input.feePercent)) / 100 + n(input.feeFixed);
  const taxPerSale = (price * n(input.taxPercent)) / 100;
  const fees = feePerSale * sales;
  const taxes = taxPerSale * sales;
  const advertising = n(input.advertising);
  const refunds = n(input.refunds);
  const other = n(input.otherExpenses);
  const totalExpenses = fees + taxes + advertising + refunds + other;
  const netProfit = revenue - fees - refunds - advertising - other - taxes;
  const earnedPerSale = price - feePerSale - taxPerSale;
  const fixedCosts = advertising + refunds + other;
  return {
    revenue,
    fees,
    taxes,
    totalExpenses,
    netProfit,
    profitPerSale: sales > 0 ? netProfit / sales : 0,
    breakEvenSales: earnedPerSale > 0 ? Math.ceil(fixedCosts / earnedPerSale) : null,
    adCostPerPurchase: sales > 0 ? advertising / sales : 0,
  };
}
