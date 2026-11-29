/**
 * Server-side pricing engine. The browser NEVER calculates authoritative
 * prices — it may render an estimate, but every booking is repriced here
 * from the database before anything is persisted.
 */

export interface QuoteExtra {
  id: string;
  name: string;
  pricePerDay: number | null;
  priceFlat: number | null;
}

export interface QuoteInput {
  dailyRate: number; // pounds per day, VAT inclusive
  pickupAt: Date;
  returnAt: Date;
  extras?: QuoteExtra[];
  promoPercentOff?: number | null;
  deposit?: number;
}

export interface Quote {
  days: number;
  dailyRate: number;
  subtotalPence: number;
  extrasTotalPence: number;
  discountTotalPence: number;
  totalPence: number;
  vatPence: number;
  depositPence: number;
  extraLines: { id: string; name: string; totalPence: number }[];
}

const toPence = (v: number) => Math.round(v * 100);
export const pence = (v: string | number) => Math.round((typeof v === "string" ? Number(v) : v) * 100);

export function rentalDays(pickupAt: Date, returnAt: Date): number {
  const ms = returnAt.getTime() - pickupAt.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

export function computeQuote(input: QuoteInput): Quote {
  const days = rentalDays(input.pickupAt, input.returnAt);
  const ratePence = toPence(input.dailyRate);
  const subtotal = ratePence * days;

  const extraLines = (input.extras ?? []).map((e) => {
    const perDay = e.pricePerDay != null ? toPence(e.pricePerDay) * days : 0;
    const flat = e.priceFlat != null ? toPence(e.priceFlat) : 0;
    return { id: e.id, name: e.name, totalPence: perDay + flat };
  });
  const extrasTotal = extraLines.reduce((acc, e) => acc + e.totalPence, 0);

  const pct = input.promoPercentOff && input.promoPercentOff > 0 ? input.promoPercentOff : 0;
  const discount = Math.round(((subtotal + extrasTotal) * pct) / 100);

  const total = Math.max(0, subtotal + extrasTotal - discount);
  const vat = Math.round(total / 6); // VAT-inclusive: 20% of net = total/6

  return {
    days,
    dailyRate: input.dailyRate,
    subtotalPence: subtotal,
    extrasTotalPence: extrasTotal,
    discountTotalPence: discount,
    totalPence: total,
    vatPence: vat,
    depositPence: toPence(input.deposit ?? 0),
    extraLines,
  };
}

export const fromPence = (p: number) => (p / 100).toFixed(2);

/**
 * Cancellation policy (server-enforced):
 *  - ≥ 72 h before pickup : 100% refund
 *  - 24–72 h before pickup: 50% refund
 *  - < 24 h before pickup : non-refundable
 */
export function cancellationRefund(pickupAt: Date, totalPence: number, now = new Date()) {
  const hours = (pickupAt.getTime() - now.getTime()) / 3_600_000;
  if (hours >= 72) return { percent: 100, amountPence: totalPence };
  if (hours >= 24) return { percent: 50, amountPence: Math.round(totalPence / 2) };
  return { percent: 0, amountPence: 0 };
}
